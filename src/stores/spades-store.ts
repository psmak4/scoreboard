import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { mapAndDateStorage } from '@/lib/persist-storage'

/** Spades is played by two teams of two partners. */
export type SpadesTeam = {
	id: string
	name: string
	/** The two partners' names; either can be left blank. */
	players: [string, string]
	/** Which player color the team shows in, so it never shifts. */
	colorIndex: number
}

/** A partner who bid nil this hand, and how many tricks they ended up taking (0 means it was made). */
export type NilBid = {
	/** 0 or 1: which partner on the team. */
	seat: number
	blind: boolean
	tricks: number
}

/** What one team bid and took in one hand. */
export type TeamHand = {
	/** The partners' combined bid, not counting anyone who bid nil. */
	bid: number
	/** Every trick the team took, including any taken by a nil bidder. */
	tricks: number
	nils: NilBid[]
}

/** One hand: what each team bid and took, in the same order as `game.teams`. */
export type SpadesHand = [TeamHand, TeamHand]

export type SpadesGame = {
	id: string
	createdAt: Date
	teams: [SpadesTeam, SpadesTeam]
	hands: SpadesHand[]
	/** The game ends once a team reaches this many points. */
	targetScore: number
}

type SpadesState = {
	games: Map<string, SpadesGame>
}

export const TRICKS_PER_HAND = 13
export const DEFAULT_TARGET_SCORE = 500
export const MIN_TARGET_SCORE = 100
export const MAX_TARGET_SCORE = 1000
export const BAG_LIMIT = 10
export const BAG_PENALTY = 100
export const NIL_POINTS = 100
export const BLIND_NIL_POINTS = 200

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

export const useSpadesStore = create<SpadesState>()(
	persist(
		() => ({
			games: new Map<string, SpadesGame>(),
		}),
		{
			name: 'scoreboard-spades-games',
			version: STORE_VERSION,
			storage: mapAndDateStorage<SpadesState>(),
		},
	),
)

/** Runs `update` on a copy of the game and saves the result. */
const updateGame = (id: string, update: (game: SpadesGame) => SpadesGame) => {
	const games = new Map(useSpadesStore.getState().games)
	const game = games.get(id)
	if (!game) return

	games.set(id, update(game))
	useSpadesStore.setState({ games })
}

const newTeam = (name: string, colorIndex: number): SpadesTeam => ({
	id: uuidv4(),
	name,
	players: ['', ''],
	colorIndex,
})

export const addGame = () => {
	const newGame: SpadesGame = {
		id: uuidv4(),
		createdAt: new Date(),
		// Tomato and sky: the two player colors furthest apart.
		teams: [newTeam('Team 1', 0), newTeam('Team 2', 3)],
		hands: [],
		targetScore: DEFAULT_TARGET_SCORE,
	}

	const games = new Map(useSpadesStore.getState().games)
	games.set(newGame.id, newGame)
	useSpadesStore.setState({ games })

	return newGame.id
}

export const deleteGame = (id: string) => {
	const games = new Map(useSpadesStore.getState().games)
	games.delete(id)

	useSpadesStore.setState({ games })
}

/** A partner's name, or "Partner 1"/"Partner 2" when it was left blank. */
export const seatName = (team: SpadesTeam, seat: number) =>
	team.players[seat]?.trim() || `Partner ${seat + 1}`

/** How one hand scored for one team. */
export type TeamHandResult = {
	/** Points from this hand, bag penalty included. */
	points: number
	/** Overtricks taken this hand (each worth 1 point). */
	bags: number
	/** True when this hand pushed the team past 10 bags and cost them 100. */
	bagPenalty: boolean
	/** Whether the team made its bid (null when both partners bid nil). */
	madeBid: boolean | null
	/** Running score after this hand. */
	total: number
	/** Bags carried toward the next penalty after this hand (0 to 9). */
	bagsCarried: number
}

/**
 * Scores one hand for one team, before bag penalties:
 * - Made bid: 10 per trick bid, plus 1 per overtrick (a bag).
 * - Set: minus 10 per trick bid.
 * - Nil: +100 if the bidder took no tricks, −100 if they took any (blind nil ±200).
 *   A failed nil bidder's tricks don't help their partner's bid, but do count as bags.
 */
export const scoreTeamHand = (hand: TeamHand) => {
	const nilTricks = hand.nils.reduce((sum, n) => sum + n.tricks, 0)
	const contractTricks = hand.tricks - nilTricks

	let points = 0
	let bags = nilTricks
	let madeBid: boolean | null = null

	if (hand.bid > 0) {
		madeBid = contractTricks >= hand.bid
		if (madeBid) {
			points += 10 * hand.bid
			bags += contractTricks - hand.bid
		} else {
			points -= 10 * hand.bid
		}
	} else {
		bags += contractTricks
	}
	points += bags

	for (const nil of hand.nils) {
		const value = nil.blind ? BLIND_NIL_POINTS : NIL_POINTS
		points += nil.tricks === 0 ? value : -value
	}

	return { points, bags, madeBid }
}

/** Every hand's result for each team, in order, with running totals and the bag penalty applied. */
export const scoreGame = (game: SpadesGame): [TeamHandResult[], TeamHandResult[]] => {
	const results: [TeamHandResult[], TeamHandResult[]] = [[], []]

	for (const t of [0, 1] as const) {
		let total = 0
		let bagsCarried = 0
		for (const hand of game.hands) {
			const { points, bags, madeBid } = scoreTeamHand(hand[t])
			bagsCarried += bags
			let handPoints = points
			let bagPenalty = false
			while (bagsCarried >= BAG_LIMIT) {
				bagsCarried -= BAG_LIMIT
				handPoints -= BAG_PENALTY
				bagPenalty = true
			}
			total += handPoints
			results[t].push({ points: handPoints, bags, bagPenalty, madeBid, total, bagsCarried })
		}
	}

	return results
}

/** Each team's current score and bags toward the next penalty. */
export const getStandings = (game: SpadesGame) => {
	const results = scoreGame(game)
	return game.teams.map((team, t) => {
		const last = results[t].at(-1)
		return {
			team,
			total: last?.total ?? 0,
			bagsCarried: last?.bagsCarried ?? 0,
			lastPoints: last?.points,
		}
	})
}

/**
 * The game ends once a team reaches the target. If both get there on the same
 * hand the higher score wins; if the scores are tied, play goes on.
 */
export const getWinner = (game: SpadesGame): SpadesTeam | null => {
	if (game.hands.length === 0) return null
	const [a, b] = getStandings(game)
	if (Math.max(a.total, b.total) < game.targetScore || a.total === b.total) return null
	return a.total > b.total ? a.team : b.team
}

export const isGameOver = (game: SpadesGame) => getWinner(game) !== null

export const updateTeams = (teams: { name: string; players: [string, string] }[], id: string) => {
	const trimmed = teams.map((t) => ({
		name: t.name.trim(),
		players: t.players.map((p) => p.trim()) as [string, string],
	}))
	if (trimmed.some((t) => t.name === '')) throw new Error('Give each team a name.')
	if (trimmed[0].name.toLowerCase() === trimmed[1].name.toLowerCase()) {
		throw new Error('The two teams need different names.')
	}

	updateGame(id, (g) => ({
		...g,
		teams: g.teams.map((team, t) => ({ ...team, ...trimmed[t] })) as [SpadesTeam, SpadesTeam],
	}))
}

const isCount = (n: number) => Number.isInteger(n) && n >= 0 && n <= TRICKS_PER_HAND

/** Throws a message to show the user if the hand can't have happened. */
const validateHand = (hand: SpadesHand, game: SpadesGame) => {
	hand.forEach((teamHand, t) => {
		const name = game.teams[t].name
		const { bid, tricks, nils } = teamHand

		if (!isCount(bid)) throw new Error(`${name}'s bid must be a whole number from 0 to 13.`)
		if (!isCount(tricks)) {
			throw new Error(`${name}'s tricks must be a whole number from 0 to 13.`)
		}

		const seats = new Set(nils.map((n) => n.seat))
		if (seats.size !== nils.length || nils.some((n) => n.seat !== 0 && n.seat !== 1)) {
			throw new Error(`Each partner on ${name} can only bid nil once.`)
		}
		if (nils.length === 2 && bid !== 0) {
			throw new Error(`Both partners on ${name} bid nil, so their bid must be 0.`)
		}
		if (nils.length < 2 && bid === 0) {
			throw new Error(
				`${name} needs a bid of at least 1. A partner who wants 0 should bid nil.`,
			)
		}

		if (nils.some((n) => !isCount(n.tricks))) {
			throw new Error(`Enter how many tricks each nil bidder on ${name} took.`)
		}
		const nilTricks = nils.reduce((sum, n) => sum + n.tricks, 0)
		if (nilTricks > tricks) {
			throw new Error(`${name}'s nil bidders can't take more tricks than the whole team.`)
		}
		if (nils.length === 2 && nilTricks !== tricks) {
			throw new Error(
				`Both partners on ${name} bid nil, so their tricks must add up to the team's.`,
			)
		}
	})

	if (hand[0].tricks + hand[1].tricks !== TRICKS_PER_HAND) {
		throw new Error(`The two teams' tricks must add up to ${TRICKS_PER_HAND}.`)
	}
}

export const addHand = (hand: SpadesHand, id: string) => {
	const game = useSpadesStore.getState().games.get(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')

	validateHand(hand, game)
	updateGame(id, (g) => ({ ...g, hands: [...g.hands, hand] }))
}

/** Replaces hand `number` (1-based). */
export const editHand = (number: number, hand: SpadesHand, id: string) => {
	const game = useSpadesStore.getState().games.get(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	validateHand(hand, game)
	updateGame(id, (g) => ({
		...g,
		hands: g.hands.map((h, i) => (i === number - 1 ? hand : h)),
	}))
}

/** Removes hand `number` (1-based); later hands move up. */
export const deleteHand = (number: number, id: string) => {
	const game = useSpadesStore.getState().games.get(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	updateGame(id, (g) => ({ ...g, hands: g.hands.filter((_, i) => i !== number - 1) }))
}

export const setTargetScore = (targetScore: number, id: string) => {
	if (
		!Number.isInteger(targetScore) ||
		targetScore < MIN_TARGET_SCORE ||
		targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(`Enter a whole number from ${MIN_TARGET_SCORE} to ${MAX_TARGET_SCORE}.`)
	}

	updateGame(id, (g) => ({ ...g, targetScore }))
}
