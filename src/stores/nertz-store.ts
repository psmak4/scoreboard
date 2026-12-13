import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'

export type NertzPlayer = {
	id: string
	name: string
	/**
	 * One entry per round of the game, so `scores[i]` is round i + 1. A player
	 * who joined mid-game has `null` for the rounds before they joined.
	 */
	scores: (number | null)[]
	/** Always the sum of `scores`; recomputed on every change, never edited directly. */
	total: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
}

export type NertzGame = {
	id: string
	createdAt: Date
	rounds: number
	players: NertzPlayer[]
	targetScore: number
}

type NertzState = {
	games: Map<string, NertzGame>
}

/**
 * The lowest and highest score one player can get in one round. You get +1 per
 * card played to the center (at most the whole 52-card deck) and -2 per card
 * left in your 13-card Nertz pile (at worst -26).
 */
export const MIN_ROUND_SCORE = -26
export const MAX_ROUND_SCORE = 52

export const DEFAULT_TARGET_SCORE = 100
export const MIN_TARGET_SCORE = 1
export const MAX_TARGET_SCORE = 10000

/** Bump this and extend `migrate` below whenever the persisted shape changes. */
const STORE_VERSION = 2

const sumScores = (scores: (number | null)[]) =>
	scores.reduce<number>((sum, score) => sum + (score ?? 0), 0)

/** Recomputes each player's total from their scores. */
const withTotals = (players: NertzPlayer[]) =>
	players.map((p) => ({ ...p, total: sumScores(p.scores) }))

/**
 * Brings saved state from an older version up to date.
 * v0 -> v1: players had no id (they were keyed by name), so give each one an id.
 * v1 -> v2: scores were stored without the rounds a late joiner missed, so pad
 * them with nulls to one entry per round; colors were picked by seat, so save
 * each player's current seat color; and totals are recomputed from scores.
 */
const migrate = (persistedState: unknown, version: number) => {
	const state = persistedState as NertzState
	if (!(state?.games instanceof Map)) return state

	const games = new Map<string, NertzGame>()
	for (const [gameId, saved] of state.games) {
		let game = saved
		if (version < 1) {
			game = {
				...game,
				players: game.players.map((p) => ({ ...p, id: p.id ?? uuidv4() })),
			}
		}
		if (version < 2) {
			game = {
				...game,
				players: withTotals(
					game.players.map((p, seat) => {
						const missed = Math.max(0, game.rounds - p.scores.length)
						return {
							...p,
							scores: [...Array<null>(missed).fill(null), ...p.scores],
							colorIndex: seat % PLAYER_COLOR_COUNT,
						}
					}),
				),
			}
		}
		games.set(gameId, game)
	}
	return { ...state, games }
}

export const useNertzStore = create<NertzState>()(
	persist(
		() => ({
			games: new Map<string, NertzGame>(),
		}),
		{
			name: 'scoreboard-nertz-games',
			version: STORE_VERSION,
			migrate,
			storage: createJSONStorage(() => localStorage, {
				replacer: (_key, value) => {
					if (value instanceof Map) {
						return {
							__type: 'Map',
							value: Array.from(value.entries()),
						}
					}
					return value
				},
				reviver: (key, value: any) => {
					if (value && value.__type === 'Map') {
						return new Map(value.value)
					}
					// JSON has no Date type, so createdAt is saved as an ISO string.
					if (key === 'createdAt' && typeof value === 'string') {
						return new Date(value)
					}
					return value
				},
			}),
		},
	),
)

/** Runs `update` on a copy of the game and saves the result. */
const updateGame = (id: string, update: (game: NertzGame) => NertzGame) => {
	const games = new Map(useNertzStore.getState().games)
	const game = games.get(id)
	if (!game) return

	games.set(id, update(game))
	useNertzStore.setState({ games })
}

export const addGame = () => {
	const newGame: NertzGame = {
		id: uuidv4(),
		createdAt: new Date(),
		rounds: 0,
		players: [],
		targetScore: DEFAULT_TARGET_SCORE,
	}

	const games = new Map(useNertzStore.getState().games)
	games.set(newGame.id, newGame)
	useNertzStore.setState({ games })

	return newGame.id
}

export const deleteGame = (id: string) => {
	const games = new Map(useNertzStore.getState().games)
	games.delete(id)

	useNertzStore.setState({ games })
}

/**
 * Returns the players who have won the game: once anyone's total reaches the
 * target score, the player with the highest total wins. A tie for the lead
 * means nobody has won yet, so the table plays another hand.
 */
export const getWinners = (game: NertzGame): NertzPlayer[] => {
	const reachedTarget = game.players.some((p) => p.total >= game.targetScore)
	if (!reachedTarget) return []

	const highest = Math.max(...game.players.map((p) => p.total))
	const leaders = game.players.filter((p) => p.total === highest)
	return leaders.length === 1 ? leaders : []
}

/** True when someone has reached the target but the lead is tied. */
export const isTiedAtTarget = (game: NertzGame) =>
	game.players.some((p) => p.total >= game.targetScore) && getWinners(game).length === 0

export const isGameOver = (game: NertzGame) => getWinners(game).length > 0

export const addPlayer = (name: string, id: string) => {
	const game = useNertzStore.getState().games.get(id)
	if (!game) return

	const trimmedName = name.trim()
	if (trimmedName === '') throw new Error('Enter a name')

	const lowerName = trimmedName.toLowerCase()
	const existing = game.players.find((p) => p.name.toLowerCase() === lowerName)
	if (existing) throw new Error(`${existing.name} is already in this game`)

	// The first color nobody at the table has, so each player keeps theirs.
	const used = new Set(game.players.map((p) => p.colorIndex))
	const free = Array.from({ length: PLAYER_COLOR_COUNT }, (_, i) => i).find((i) => !used.has(i))

	const newPlayer: NertzPlayer = {
		id: uuidv4(),
		name: trimmedName,
		// They sat out every round played before they joined.
		scores: Array<null>(game.rounds).fill(null),
		total: 0,
		colorIndex: free ?? game.players.length % PLAYER_COLOR_COUNT,
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, newPlayer] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = useNertzStore.getState().games.get(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// Drop rounds nobody left at the table played (all of them, if no one is left).
		const keep = Array.from({ length: g.rounds }, (_, i) =>
			players.some((p) => p.scores[i] !== null && p.scores[i] !== undefined),
		)
		return {
			...g,
			rounds: keep.filter(Boolean).length,
			players: withTotals(
				players.map((p) => ({ ...p, scores: p.scores.filter((_, i) => keep[i]) })),
			),
		}
	})
}

/** Throws a message to show the user if any score isn't allowed. */
const validateScores = (scores: number[], game: NertzGame) => {
	if (scores.length !== game.players.length || scores.some((s) => !Number.isInteger(s))) {
		throw new Error('Enter a whole-number score for every player.')
	}
	if (scores.some((s) => s < MIN_ROUND_SCORE || s > MAX_ROUND_SCORE)) {
		throw new Error(
			`Each score must be between ${MIN_ROUND_SCORE} and ${MAX_ROUND_SCORE}: +1 per card in the center, −2 per card left in your Nertz pile.`,
		)
	}
}

export const addRound = (scores: number[], id: string) => {
	const game = useNertzStore.getState().games.get(id)
	if (!game) return

	validateScores(scores, game)
	if (isGameOver(game)) throw new Error('This game is already over')

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds + 1,
		players: withTotals(g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] }))),
	}))
}

/**
 * Replaces the scores of round `round` (1-based). `scores` lines up with the
 * players; a `null` keeps a player's entry blank (they sat that round out).
 */
export const editRound = (round: number, scores: (number | null)[], id: string) => {
	const game = useNertzStore.getState().games.get(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")

	validateScores(
		scores.filter((s): s is number => s !== null),
		{ ...game, players: game.players.filter((_, i) => scores[i] !== null) },
	)
	if (scores.length !== game.players.length || scores.every((s) => s === null)) {
		throw new Error('Enter a score for at least one player.')
	}

	updateGame(id, (g) => ({
		...g,
		players: withTotals(
			g.players.map((p, i) => ({
				...p,
				scores: p.scores.map((s, r) => (r === round - 1 ? scores[i] : s)),
			})),
		),
	}))
}

/** Removes round `round` (1-based) from the game; later rounds move up. */
export const deleteRound = (round: number, id: string) => {
	const game = useNertzStore.getState().games.get(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds - 1,
		players: withTotals(
			g.players.map((p) => ({ ...p, scores: p.scores.filter((_, r) => r !== round - 1) })),
		),
	}))
}

export const setTargetScore = (targetScore: number, id: string) => {
	if (
		!Number.isInteger(targetScore) ||
		targetScore < MIN_TARGET_SCORE ||
		targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(
			`Enter a whole number from ${MIN_TARGET_SCORE} to ${MAX_TARGET_SCORE.toLocaleString()}.`,
		)
	}

	updateGame(id, (g) => ({ ...g, targetScore }))
}
