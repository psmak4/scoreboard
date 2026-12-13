import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'
import { mapAndDateStorage } from '@/lib/persist-storage'

export type GolfPlayer = {
	id: string
	name: string
	/** One hand score per hole played, so `scores[i]` is hole i + 1. */
	scores: number[]
	/** Always the sum of `scores`; recomputed on every change, never edited directly. */
	total: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
}

export type GolfGame = {
	id: string
	createdAt: Date
	/** How many holes (hands) have been scored so far. */
	holesPlayed: number
	/** How many holes the game lasts; the game ends once this many are scored. */
	holeCount: number
	players: GolfPlayer[]
}

type GolfState = {
	games: Map<string, GolfGame>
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

export const useGolfStore = create<GolfState>()(
	persist(
		() => ({
			games: new Map<string, GolfGame>(),
		}),
		{
			name: 'scoreboard-golf-games',
			version: STORE_VERSION,
			storage: mapAndDateStorage<GolfState>(),
		},
	),
)

/** Runs `update` on a copy of the game and saves the result. */
const updateGame = (id: string, update: (game: GolfGame) => GolfGame) => {
	const games = new Map(useGolfStore.getState().games)
	const game = games.get(id)
	if (!game) return

	games.set(id, update(game))
	useGolfStore.setState({ games })
}

export const addGame = () => {
	const newGame: GolfGame = {
		id: uuidv4(),
		createdAt: new Date(),
		holesPlayed: 0,
		holeCount: DEFAULT_HOLE_COUNT,
		players: [],
	}

	const games = new Map(useGolfStore.getState().games)
	games.set(newGame.id, newGame)
	useGolfStore.setState({ games })

	return newGame.id
}

export const deleteGame = (id: string) => {
	const games = new Map(useGolfStore.getState().games)
	games.delete(id)

	useGolfStore.setState({ games })
}

export const isGameOver = (game: GolfGame) =>
	game.players.length > 0 && game.holesPlayed >= game.holeCount

/** Once the last hole is scored, everyone with the lowest total wins; ties share the win. */
export const getWinners = (game: GolfGame): GolfPlayer[] => {
	if (!isGameOver(game)) return []

	const lowest = Math.min(...game.players.map((p) => p.total))
	return game.players.filter((p) => p.total === lowest)
}

export const addPlayer = (name: string, id: string) => {
	const game = useGolfStore.getState().games.get(id)
	if (!game) return

	// Low score wins, so someone who skipped holes would be ahead for free.
	if (game.holesPlayed > 0) {
		throw new Error('Players can only join before the first hole is scored.')
	}

	const trimmedName = name.trim()
	if (trimmedName === '') throw new Error('Enter a name')

	const lowerName = trimmedName.toLowerCase()
	const existing = game.players.find((p) => p.name.toLowerCase() === lowerName)
	if (existing) throw new Error(`${existing.name} is already in this game`)

	// The first color nobody at the table has, so each player keeps theirs.
	const used = new Set(game.players.map((p) => p.colorIndex))
	const free = Array.from({ length: PLAYER_COLOR_COUNT }, (_, i) => i).find((i) => !used.has(i))

	const newPlayer: GolfPlayer = {
		id: uuidv4(),
		name: trimmedName,
		scores: [],
		total: 0,
		colorIndex: free ?? game.players.length % PLAYER_COLOR_COUNT,
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, newPlayer] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = useGolfStore.getState().games.get(id)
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
	const game = useGolfStore.getState().games.get(id)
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
	const game = useGolfStore.getState().games.get(id)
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
	const game = useGolfStore.getState().games.get(id)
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
	const game = useGolfStore.getState().games.get(id)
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
