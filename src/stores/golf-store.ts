import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import type { GameSummary } from '@/lib/game-summary'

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
}

/**
 * The lowest and highest score one player can get on one hole. Hands are scored
 * at the table and house rules vary (jokers, bonuses for matching columns,
 * doubling the player who knocked), so this only catches typos.
 */
export const MIN_HOLE_SCORE = -50
export const MAX_HOLE_SCORE = 150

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
})
const { getGame, updateGame } = store

export const useGolfStore = store.useStore
export const deleteGame = store.deleteGame

/** Starts a game; given a table (for a rematch), seats those players in their colors. */
export const addGame = (table: readonly Seat[] = [], holeCount = DEFAULT_HOLE_COUNT) =>
	store.addGame({
		holesPlayed: 0,
		holeCount,
		players: seatTable(table).map((p) => ({ ...p, scores: [], total: 0 })),
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players), game.holeCount)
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

/** Throws a message to show the user if any score isn't allowed. */
const validateScores = (scores: number[], game: GolfGame) => {
	if (scores.length !== game.players.length || scores.some((s) => !Number.isInteger(s))) {
		throw new Error('Enter a whole-number score for every player.')
	}
	if (scores.some((s) => s < MIN_HOLE_SCORE || s > MAX_HOLE_SCORE)) {
		throw new Error(`Each score must be between ${MIN_HOLE_SCORE} and ${MAX_HOLE_SCORE}.`)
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
	const oldestFirst = [...games].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
	for (const game of oldestFirst) {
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
