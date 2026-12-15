import { v4 as uuidv4 } from 'uuid'
import { createGameStore, type Seat } from '@/lib/game-store'
import type { GameSummary } from '@/lib/game-summary'
import { findProfileByName } from '@/stores/roster-store'

/** Spades is played by two teams of two partners. */
export type SpadesTeam = {
	id: string
	name: string
	/** The two partners' names; either can be left blank. */
	players: [string, string]
	/**
	 * The partners' saved player ids, lined up with `players`; null for a
	 * guest or a blank seat. Missing on games from before saved players.
	 */
	profileIds?: [string | null, string | null]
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

const store = createGameStore<SpadesGame>({
	name: 'scoreboard-spades-games',
	version: STORE_VERSION,
})
const { getGame, updateGame } = store

export const useSpadesStore = store.useStore
export const deleteGame = store.deleteGame

const newTeam = (
	name: string,
	colorIndex: number,
	players: [string, string] = ['', ''],
	profileIds?: [string | null, string | null],
): SpadesTeam => ({
	id: uuidv4(),
	name,
	players,
	...(profileIds?.some(Boolean) ? { profileIds } : {}),
	colorIndex,
})

/**
 * A seat at the table: a team from an earlier game, looked up by its id for a
 * rematch, or one of four players picked from a group.
 */
type TableSeat = { id: string } & Partial<Seat>

/** Finds a team by id in any saved game, newest game first. */
const findTeam = (id: string) =>
	[...store.useStore.getState().games.values()]
		.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
		.flatMap((g) => g.teams)
		.find((team) => team.id === id)

/**
 * Starts a game and returns its id. Pass a table (the two teams from an
 * earlier game) for a rematch: same team names, partners and colors.
 */
export const addGame = (table: readonly TableSeat[] = []) => {
	const [a, b] = table.map((seat) => findTeam(seat.id))
	// Four players in seat order: partners sit across, so 1st + 3rd play 2nd + 4th.
	const seats = table.length === 4 && table.every((s) => s.name) ? table : null
	const teamOf = (name: string, x: number, y: number) =>
		newTeam(
			name,
			x === 0 ? 0 : 3,
			[seats![x].name!, seats![y].name!],
			[seats![x].profileId ?? null, seats![y].profileId ?? null],
		)
	const teams: [SpadesTeam, SpadesTeam] =
		a && b
			? [
					newTeam(a.name, a.colorIndex, [...a.players], a.profileIds),
					newTeam(b.name, b.colorIndex, [...b.players], b.profileIds),
				]
			: seats
				? [teamOf('Team 1', 0, 2), teamOf('Team 2', 1, 3)]
				: // Tomato and sky: the two player colors furthest apart.
					[newTeam('Team 1', 0), newTeam('Team 2', 3)]

	return store.addGame({ teams, hands: [], targetScore: DEFAULT_TARGET_SCORE })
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

/** True while a team still has its starting "Team 1"/"Team 2" name. */
const hasDefaultName = (team: SpadesTeam) => /^team [12]$/i.test(team.name.trim())

/**
 * What a team is called on the landing page and in its Hall of fame. A team
 * that kept its default name goes by its partners instead ("Ann + Bob"), so
 * wins follow the people rather than "Team 1".
 */
export const teamLabel = (team: SpadesTeam) => {
	const partners = team.players.map((p) => p.trim()).filter(Boolean)
	return hasDefaultName(team) && partners.length > 0 ? partners.join(' + ') : team.name
}

/** One saved game as the landing page sees it: each team is a "player". */
/**
 * A partnership of two saved players counts as the same team in the Hall of
 * fame whatever it's called, and whichever seat each partner took.
 */
const partnershipField = (team: SpadesTeam) => {
	const ids = team.profileIds
	if (!ids?.[0] || !ids[1]) return {}
	return { profileId: [ids[0], ids[1]].sort().join('+') }
}

export const summarizeGame = (game: SpadesGame): GameSummary => {
	const standings = getStandings(game)
	const winner = getWinner(game)
	const hands = game.hands.length
	const leadersTied = standings[0].total === standings[1].total
	const reachedTarget = standings.some((s) => s.total >= game.targetScore)

	return {
		id: game.id,
		createdAt: game.createdAt,
		players: standings.map(({ team, total }) => ({
			id: team.id,
			name: teamLabel(team),
			colorIndex: team.colorIndex,
			...partnershipField(team),
			score: total,
		})),
		winnerIds: winner ? [winner.id] : [],
		progress:
			hands === 0
				? `To ${game.targetScore} · Not started`
				: reachedTarget && leadersTied
					? `Tied after hand ${hands}`
					: `Hand ${hands} played`,
	}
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

	// A partner whose name matches a saved player is linked to them.
	const linked = trimmed.map((t) => {
		const profileIds = t.players.map((name) => findProfileByName(name)?.id ?? null) as [
			string | null,
			string | null,
		]
		if (profileIds[0] && profileIds[0] === profileIds[1]) {
			throw new Error(`${t.players[0]} can't partner themselves.`)
		}
		return { ...t, profileIds }
	})
	const allIds = linked.flatMap((t) => t.profileIds).filter(Boolean)
	if (new Set(allIds).size !== allIds.length) {
		throw new Error('Each saved player can only sit in one seat.')
	}

	updateGame(id, (g) => ({
		...g,
		teams: g.teams.map((team, t) => {
			const { profileIds: _old, ...rest } = team
			const { profileIds, ...fields } = linked[t]
			return { ...rest, ...fields, ...(profileIds.some(Boolean) ? { profileIds } : {}) }
		}) as [SpadesTeam, SpadesTeam],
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
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')

	validateHand(hand, game)
	updateGame(id, (g) => ({ ...g, hands: [...g.hands, hand] }))
}

/** Replaces hand `number` (1-based). */
export const editHand = (number: number, hand: SpadesHand, id: string) => {
	const game = getGame(id)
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
	const game = getGame(id)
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

export type SpadesRecords = {
	/** The most points one team scored in a single hand, over every saved game. */
	bestHand: { name: string; points: number } | null
	/** Nil bids that took no tricks, and how many of those were blind. */
	nilsMade: number
	blindNilsMade: number
}

/** Spades-only Hall of fame records across every saved game, finished or not. */
export const computeRecords = (games: Iterable<SpadesGame>): SpadesRecords => {
	let bestHand: SpadesRecords['bestHand'] = null
	let nilsMade = 0
	let blindNilsMade = 0

	for (const game of games) {
		scoreGame(game).forEach((results, t) => {
			for (const result of results) {
				if (!bestHand || result.points > bestHand.points) {
					bestHand = { name: teamLabel(game.teams[t]), points: result.points }
				}
			}
		})
		for (const hand of game.hands) {
			for (const nil of hand.flatMap((teamHand) => teamHand.nils)) {
				if (nil.tricks !== 0) continue
				nilsMade += 1
				if (nil.blind) blindNilsMade += 1
			}
		}
	}

	return { bestHand, nilsMade, blindNilsMade }
}
