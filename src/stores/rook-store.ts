import { createGameStore, gameTimes } from '@/lib/game-store'
import { type GameSummary, newestFirst } from '@/lib/game-summary'
import {
	copyTeams,
	dealerAt,
	partnershipField,
	renameTeams,
	seatTeams,
	teamLabel,
	type TableSeat,
	type Team,
	type TeamNames,
} from '@/lib/teams'

/** Rook is played by two teams of two partners. */
export type RookTeam = Team

/**
 * One hand, as the table logged it: which team won the bid, what it bid, and
 * how many counter points it took. The other team took the rest of the deck's
 * points, so a hand never needs more than these three numbers.
 */
export type RookHand = {
	bidder: 0 | 1
	bid: number
	/** The counter points the bidding team took, nest included if it won the last trick. */
	points: number
}

/**
 * How many counter points one hand holds, which says which deck the table
 * plays with:
 * - 120: the official rules (Kentucky Discard). 1s out; 5s are 5, 10s and 14s
 *   are 10, the Rook bird is 20.
 * - 180: Kentucky Rook. The 1s stay in and count 15 each.
 * - 200: the 180 deck plus 20 for winning the last trick.
 */
export type RookDeck = 120 | 180 | 200

export type RookGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	teams: [RookTeam, RookTeam]
	hands: RookHand[]
	/** The game ends once a team reaches this many points. */
	targetScore: number
	/** The counter points in one hand. Fixed once the first hand is logged. */
	deck: RookDeck
	/** The lowest bid allowed. */
	minBid: number
	/** Which seat dealt the first hand (0 to 3, around the table). */
	firstDealer: number
}

export const DECKS: readonly {
	points: RookDeck
	label: string
	hint: string
	minBid: number
}[] = [
	{
		points: 120,
		label: 'Official (120)',
		hint: '1s out. 5s are 5, 10s and 14s are 10, the Rook bird 20.',
		minBid: 70,
	},
	{
		points: 180,
		label: 'With 1s (180)',
		hint: 'Kentucky Rook: the 1s stay in and count 15 each.',
		minBid: 100,
	},
	{
		points: 200,
		label: '1s + last trick (200)',
		hint: 'The 180 deck, plus 20 for taking the last trick.',
		minBid: 100,
	},
]

export const DEFAULT_DECK: RookDeck = 120
export const DEFAULT_MIN_BID = 70
export const DEFAULT_TARGET_SCORE = 300
export const MIN_TARGET_SCORE = 50
export const MAX_TARGET_SCORE = 5000
/** Bids and counter points always come in fives. */
export const POINT_STEP = 5

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<RookGame>({
	name: 'scoreboard-rook-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.hands.length,
})
const { getGame, updateGame } = store

export const useRookStore = store.useStore
export const deleteGame = store.deleteGame

const newestGames = () => newestFirst(store.useStore.getState().games.values())

/** Finds a team by id in any saved game, newest game first. */
const findTeam = (id: string) =>
	newestGames()
		.flatMap((g) => g.teams)
		.find((team) => team.id === id)

/** The rules a new game copies: the same table's last game, else the newest game. */
const houseRules = (game: RookGame | undefined) => ({
	targetScore: game?.targetScore ?? DEFAULT_TARGET_SCORE,
	deck: game?.deck ?? DEFAULT_DECK,
	minBid: game?.minBid ?? DEFAULT_MIN_BID,
})

/**
 * Starts a game and returns its id. Pass a table (the two teams from an
 * earlier game) for a rematch: same teams, colors and rules. Four players
 * from a group sit 1st + 3rd against 2nd + 4th. New tables get the newest
 * game's rules, so a house that plays to 500 only sets it once.
 */
export const addGame = (table: readonly TableSeat[] = []) => {
	const teams = seatTeams(table, findTeam)
	const games = newestGames()
	const earlier =
		games.find((g) => g.teams.some((team) => table.some((seat) => seat.id === team.id))) ??
		games[0]

	return store.addGame({ teams, hands: [], ...houseRules(earlier), firstDealer: 0 })
}

/**
 * Starts a new game with this game's teams (same names, partners and colors)
 * and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return (
		game &&
		store.addGame({
			teams: copyTeams(game.teams),
			hands: [],
			...houseRules(game),
			firstDealer: 0,
		})
	)
}

/** True when the bidding team took at least what it bid. */
export const madeBid = (hand: RookHand) => hand.points >= hand.bid

/**
 * The points each team got from one hand, in team order. Made it: each team
 * scores the counters it took. Set: the bidders lose their bid and the other
 * team still scores its counters.
 */
export const handPoints = (hand: RookHand, deck: RookDeck): [number, number] => {
	const points: [number, number] = [0, 0]
	points[hand.bidder] = madeBid(hand) ? hand.points : -hand.bid
	points[1 - hand.bidder] = deck - hand.points
	return points
}

/** Every hand's points for each team, with running totals. */
export const scoreGame = (game: RookGame) => {
	const totals: [number, number] = [0, 0]
	return game.hands.map((hand) => {
		const points = handPoints(hand, game.deck)
		totals[0] += points[0]
		totals[1] += points[1]
		return { points, totals: [...totals] as [number, number] }
	})
}

/** Each team's current score and what it got last hand. */
export const getStandings = (game: RookGame) => {
	const results = scoreGame(game)
	const last = results.at(-1)
	return game.teams.map((team, t) => ({
		team,
		total: last?.totals[t] ?? 0,
		lastPoints: last?.points[t],
	}))
}

/**
 * The game ends once a team reaches the target. If both get there on the
 * same hand the higher score wins; tied, play goes on.
 */
export const getWinner = (game: RookGame): RookTeam | null => {
	if (game.hands.length === 0) return null
	const [a, b] = getStandings(game)
	if (Math.max(a.total, b.total) < game.targetScore || a.total === b.total) return null
	return a.total > b.total ? a.team : b.team
}

export const isGameOver = (game: RookGame) => getWinner(game) !== null

/**
 * Who deals the next hand, or null until all four partners have names. The
 * deal passes to the left after every hand, and bidding starts at the
 * dealer's left.
 */
export const nextDealer = (game: RookGame) =>
	dealerAt(game.teams, game.firstDealer + game.hands.length)

/** Moves the deal one seat to the left, for when the table started somewhere else. */
export const passDeal = (id: string) => {
	updateGame(id, (g) => ({ ...g, firstDealer: (g.firstDealer + 1) % 4 }))
}

export const summarizeGame = (game: RookGame): GameSummary => {
	const standings = getStandings(game)
	const winner = getWinner(game)
	const hands = game.hands.length
	const leadersTied = standings[0].total === standings[1].total
	const reachedTarget = standings.some((s) => s.total >= game.targetScore)

	return {
		id: game.id,
		...gameTimes(game),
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

export const updateTeams = (names: readonly TeamNames[], id: string) => {
	const game = getGame(id)
	if (!game) return
	const teams = renameTeams(game.teams, names)
	updateGame(id, (g) => ({ ...g, teams }))
}

const isFive = (n: number) => Number.isInteger(n) && n % POINT_STEP === 0

/**
 * Throws a message to show the user if no real hand could go this way: a bid
 * under the table's minimum or over the deck's points, or counter points
 * that aren't a multiple of 5 or more than the deck holds.
 */
const validateHand = (hand: RookHand, game: Pick<RookGame, 'deck' | 'minBid'>) => {
	if (hand.bidder !== 0 && hand.bidder !== 1) throw new Error('Pick the team that won the bid.')
	if (!isFive(hand.bid) || hand.bid < game.minBid || hand.bid > game.deck) {
		throw new Error(
			`Bids go up in 5s from ${game.minBid} to ${game.deck}, the most points in a hand.`,
		)
	}
	if (!isFive(hand.points) || hand.points < 0 || hand.points > game.deck) {
		throw new Error(`Counters come in 5s, so points go in 5s from 0 to ${game.deck}.`)
	}
}

/** Only the fields a hand needs, so a form's leftovers never get saved. */
const cleanHand = ({ bidder, bid, points }: RookHand): RookHand => ({ bidder, bid, points })

export const addHand = (hand: RookHand, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')

	validateHand(hand, game)
	updateGame(id, (g) => ({ ...g, hands: [...g.hands, cleanHand(hand)] }))
}

/** Replaces hand `number` (1-based). */
export const editHand = (number: number, hand: RookHand, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	validateHand(hand, game)
	updateGame(id, (g) => ({
		...g,
		hands: g.hands.map((h, i) => (i === number - 1 ? cleanHand(hand) : h)),
	}))
}

/** Removes hand `number` (1-based); later hands move up. */
export const deleteHand = (number: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	updateGame(id, (g) => ({ ...g, hands: g.hands.filter((_, i) => i !== number - 1) }))
}

export type RookRules = Pick<RookGame, 'targetScore' | 'deck' | 'minBid'>

/**
 * Sets the target, the deck and the lowest bid. The deck can't change once a
 * hand is logged (every hand's points depend on it), and a new minimum can't
 * leave an earlier bid under it.
 */
export const setRules = ({ targetScore, deck, minBid }: RookRules, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (
		!Number.isInteger(targetScore) ||
		targetScore < MIN_TARGET_SCORE ||
		targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(`Play to a whole number from ${MIN_TARGET_SCORE} to ${MAX_TARGET_SCORE}.`)
	}
	if (!DECKS.some((d) => d.points === deck)) throw new Error('Pick the deck your table uses.')
	if (deck !== game.deck && game.hands.length > 0) {
		throw new Error('The deck can’t change once a hand is logged. Start a new game for that.')
	}
	if (!isFive(minBid) || minBid < POINT_STEP || minBid > deck) {
		throw new Error(`The lowest bid goes in 5s from ${POINT_STEP} to ${deck}.`)
	}
	const under = game.hands.findIndex((hand) => hand.bid < minBid)
	if (under !== -1) {
		throw new Error(`Hand ${under + 1} was bid under ${minBid}. Fix that hand first.`)
	}

	updateGame(id, (g) => ({ ...g, targetScore, deck, minBid }))
}

export type RookRecords = {
	/** The biggest bid any team made, and who made it. */
	bestBid: { bid: number; team: string } | null
	/** Bids that got set over every saved game, and the team that set them the most. */
	sets: { count: number; leader: string | null }
}

/** The label with the highest count, or null on a tie for the most. */
const topOf = (counts: Map<string, number>) => {
	const sorted = [...counts].sort((a, b) => b[1] - a[1])
	if (sorted.length === 0 || sorted[1]?.[1] === sorted[0][1]) return null
	return sorted[0][0]
}

/** Rook-only Hall of fame records across every saved game, finished or not. */
export const computeRecords = (games: Iterable<RookGame>): RookRecords => {
	let bestBid: RookRecords['bestBid'] = null
	const setters = new Map<string, number>()
	let setCount = 0

	for (const game of games) {
		for (const hand of game.hands) {
			if (madeBid(hand)) {
				if (!bestBid || hand.bid > bestBid.bid) {
					bestBid = { bid: hand.bid, team: teamLabel(game.teams[hand.bidder]) }
				}
			} else {
				setCount += 1
				const label = teamLabel(game.teams[1 - hand.bidder])
				setters.set(label, (setters.get(label) ?? 0) + 1)
			}
		}
	}

	return { bestBid, sets: { count: setCount, leader: topOf(setters) } }
}
