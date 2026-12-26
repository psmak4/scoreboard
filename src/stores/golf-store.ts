import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import { type GameSummary, oldestFirst } from '@/lib/game-summary'

export type GolfPlayer = {
	id: string
	name: string
	/** One hand score per hole played, so `scores[i]` is hole i + 1. */
	scores: number[]
	/** Always the sum of `scores`; recomputed on every change, never edited directly. */
	total: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type GolfGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** How many holes (hands) have been scored so far. */
	holesPlayed: number
	/** How many holes the game lasts; the game ends once this many are scored. */
	holeCount: number
	players: GolfPlayer[]
	/** Cards dealt to each player; missing in games saved before it was a choice (6). */
	cards?: GolfCards
	/** House rule: jokers are in the deck, worth −2. Missing means no jokers. */
	jokers?: boolean
}

/** Four-card golf deals two columns of two; six-card golf, three columns of two. */
export type GolfCards = 4 | 6
export const CARD_CHOICES: readonly GolfCards[] = [4, 6]

export type GolfRules = { cards: GolfCards; jokers: boolean }

export const DEFAULT_RULES: GolfRules = { cards: 6, jokers: false }

/** A game's rules, filling in the defaults for games saved before they were choices. */
export const rulesOf = (game: Pick<GolfGame, 'cards' | 'jokers'>): GolfRules => ({
	cards: game.cards ?? DEFAULT_RULES.cards,
	jokers: game.jokers ?? DEFAULT_RULES.jokers,
})

/**
 * The lowest and highest hand possible under these rules. Cards sit in
 * columns of two and a matching pair cancels to 0, so the best a column can
 * do is a 2 (−2) beside a king (0), or a 2 beside a joker (−4) when jokers are
 * in. The worst is two different 10-point cards, like a jack and a queen (20).
 */
export const holeScoreRange = ({ cards, jokers }: GolfRules) => {
	const columns = cards / 2
	return { min: columns * (jokers ? -4 : -2), max: columns * 20 }
}

export const DEFAULT_HOLE_COUNT = 9
export const MIN_HOLE_COUNT = 1
export const MAX_HOLE_COUNT = 36

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const withTotals = (players: GolfPlayer[]) =>
	players.map((p) => ({ ...p, total: p.scores.reduce((sum, s) => sum + s, 0) }))

const store = createGameStore<GolfGame>({
	name: 'scoreboard-golf-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.holesPlayed,
})
const { getGame, updateGame } = store

export const useGolfStore = store.useStore
export const deleteGame = store.deleteGame

/** Starts a game; given a table (for a rematch), seats those players in their colors. */
export const addGame = (
	table: readonly Seat[] = [],
	holeCount = DEFAULT_HOLE_COUNT,
	rules: GolfRules = DEFAULT_RULES,
) =>
	store.addGame({
		holesPlayed: 0,
		holeCount,
		cards: rules.cards,
		jokers: rules.jokers,
		players: seatTable(table).map((p) => ({ ...p, scores: [], total: 0 })),
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players), game.holeCount, rulesOf(game))
}

export const isGameOver = (game: GolfGame) =>
	game.players.length > 0 && game.holesPlayed >= game.holeCount

/** Once the last hole is scored, everyone with the lowest total wins; ties share the win. */
export const getWinners = (game: GolfGame): GolfPlayer[] => {
	if (!isGameOver(game)) return []

	const lowest = Math.min(...game.players.map((p) => p.total))
	return game.players.filter((p) => p.total === lowest)
}

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// Low score wins, so someone who skipped holes would be ahead for free.
	if (game.holesPlayed > 0) {
		throw new Error('Players can only join before the first hole is scored.')
	}

	const player: GolfPlayer = { ...newPlayer(seat, game.players), scores: [], total: 0 }

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// With nobody left, the holes played go with them.
		return { ...g, holesPlayed: players.length === 0 ? 0 : g.holesPlayed, players }
	})
}

/** Why a hand can't happen under these rules, or null if it can. */
const outOfRange = (score: number, rules: GolfRules) => {
	const { min, max } = holeScoreRange(rules)
	if (score >= min && score <= max) return null
	const deal = `${rules.cards}-card golf${rules.jokers ? ' with jokers' : ''}`
	return score < min
		? `${score} can't happen: the lowest hand in ${deal} is ${min}.`
		: `${score} can't happen: the highest hand in ${deal} is ${max}.`
}

/** Throws a message to show the user if any score isn't allowed. */
const validateScores = (scores: number[], game: GolfGame) => {
	if (scores.length !== game.players.length || scores.some((s) => !Number.isInteger(s))) {
		throw new Error('Enter a whole-number score for every player.')
	}
	const rules = rulesOf(game)
	for (const score of scores) {
		const problem = outOfRange(score, rules)
		if (problem) throw new Error(problem)
	}
}

export const addHole = (scores: number[], id: string) => {
	const game = getGame(id)
	if (!game) return

	validateScores(scores, game)
	if (isGameOver(game)) throw new Error('This game is already over')

	updateGame(id, (g) => ({
		...g,
		holesPlayed: g.holesPlayed + 1,
		players: withTotals(g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] }))),
	}))
}

/** Replaces the scores of hole `hole` (1-based); `scores` lines up with the players. */
export const editHole = (hole: number, scores: number[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (hole < 1 || hole > game.holesPlayed) throw new Error("That hole doesn't exist")

	validateScores(scores, game)

	updateGame(id, (g) => ({
		...g,
		players: withTotals(
			g.players.map((p, i) => ({
				...p,
				scores: p.scores.map((s, h) => (h === hole - 1 ? scores[i] : s)),
			})),
		),
	}))
}

/** Removes hole `hole` (1-based) from the game; later holes move up. */
export const deleteHole = (hole: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (hole < 1 || hole > game.holesPlayed) throw new Error("That hole doesn't exist")

	updateGame(id, (g) => ({
		...g,
		holesPlayed: g.holesPlayed - 1,
		players: withTotals(
			g.players.map((p) => ({ ...p, scores: p.scores.filter((_, h) => h !== hole - 1) })),
		),
	}))
}

/** Changes how many holes the game lasts. It can't be fewer than the holes already played. */
export const setHoleCount = (holeCount: number, id: string) => {
	const game = getGame(id)
	if (!game) return

	if (!Number.isInteger(holeCount) || holeCount < MIN_HOLE_COUNT || holeCount > MAX_HOLE_COUNT) {
		throw new Error(`Enter a whole number from ${MIN_HOLE_COUNT} to ${MAX_HOLE_COUNT}.`)
	}
	if (holeCount < game.holesPlayed) {
		throw new Error(
			`${game.holesPlayed} holes are already played. Delete some first to play fewer.`,
		)
	}

	updateGame(id, (g) => ({ ...g, holeCount }))
}

/**
 * Changes how many cards are dealt and whether jokers are in. Every hand
 * already scored has to be possible under the new rules.
 */
export const setRules = (rules: GolfRules, id: string) => {
	const game = getGame(id)
	if (!game) return

	if (!CARD_CHOICES.includes(rules.cards)) throw new Error('Pick 4 or 6 cards.')
	const { min, max } = holeScoreRange(rules)
	for (const player of game.players) {
		const hole = player.scores.findIndex((s) => s < min || s > max)
		if (hole >= 0) {
			throw new Error(
				`${player.name} scored ${player.scores[hole]} on hole ${hole + 1}, which can't happen with those rules. Fix that hole first.`,
			)
		}
	}

	updateGame(id, (g) => ({ ...g, cards: rules.cards, jokers: rules.jokers }))
}

/** A short label for the rules, like "6 cards" or "4 cards + jokers". */
export const rulesLabel = (rules: GolfRules) =>
	`${rules.cards} cards${rules.jokers ? ' + jokers' : ''}`

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: GolfGame): GameSummary => ({
	id: game.id,
	...gameTimes(game),
	players: game.players.map(({ id, name, colorIndex, profileId, total }) => ({
		id,
		name,
		colorIndex,
		...profileField(profileId),
		score: total,
	})),
	winnerIds: getWinners(game).map((p) => p.id),
	progress:
		game.holesPlayed === 0
			? `${game.holeCount} holes · Not started`
			: `${game.holesPlayed} of ${game.holeCount} holes played`,
})

export type GolfRecords = {
	/** The lowest score anyone got on one hole, and who (the first to get it). */
	bestHole: { name: string; colorIndex: number; score: number } | null
	/** Holes scored across every saved game. */
	holesPlayed: number
}

/** Golf's own Hall of fame records, over every saved game, finished or not. */
export const getRecords = (games: Iterable<GolfGame>): GolfRecords => {
	let bestHole: GolfRecords['bestHole'] = null
	let holesPlayed = 0
	for (const game of oldestFirst(games)) {
		holesPlayed += game.holesPlayed
		for (let hole = 0; hole < game.holesPlayed; hole++) {
			for (const { name, colorIndex, scores } of game.players) {
				const score = scores[hole]
				if (!bestHole || score < bestHole.score) bestHole = { name, colorIndex, score }
			}
		}
	}
	return { bestHole, holesPlayed }
}
