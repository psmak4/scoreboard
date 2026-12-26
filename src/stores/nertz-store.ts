import { v4 as uuidv4 } from 'uuid'
import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
	type GamesState,
} from '@/lib/game-store'
import type { GameSummary } from '@/lib/game-summary'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'

export type NertzPlayer = {
	id: string
	name: string
	/**
	 * One entry per round of the game, so `scores[i]` is round i + 1. A player
	 * who joined mid-game has `null` for the rounds before they joined.
	 */
	scores: (number | null)[]
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type NertzGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	rounds: number
	players: NertzPlayer[]
	targetScore: number
}

/** A player with their running total, worked out from their scores (it isn't saved). */
export type ScoredNertzPlayer = NertzPlayer & { total: number }

type NertzState = GamesState<NertzGame>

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
const STORE_VERSION = 3

const sumScores = (scores: (number | null)[]) =>
	scores.reduce<number>((sum, score) => sum + (score ?? 0), 0)

/** Each player with their total, in seat order. */
export const scorePlayers = (game: NertzGame): ScoredNertzPlayer[] =>
	game.players.map((p) => ({ ...p, total: sumScores(p.scores) }))

/**
 * Brings saved state from an older version up to date.
 * v0 -> v1: players had no id (they were keyed by name), so give each one an id.
 * v1 -> v2: scores were stored without the rounds a late joiner missed, so pad
 * them with nulls to one entry per round; colors were picked by seat, so save
 * each player's current seat color.
 * v2 -> v3: totals were saved beside the scores; they're worked out instead now.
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
				players: game.players.map((p, seat) => {
					const missed = Math.max(0, game.rounds - p.scores.length)
					return {
						...p,
						scores: [...Array<null>(missed).fill(null), ...p.scores],
						colorIndex: seat % PLAYER_COLOR_COUNT,
					}
				}),
			}
		}
		if (version < 3) {
			game = {
				...game,
				players: game.players.map((player) => {
					const { total: _total, ...rest } = player as NertzPlayer & { total?: number }
					return rest
				}),
			}
		}
		games.set(gameId, game)
	}
	return { ...state, games }
}

const store = createGameStore<NertzGame>({
	name: 'scoreboard-nertz-games',
	version: STORE_VERSION,
	migrate,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.rounds,
})
const { getGame, updateGame } = store

export const useNertzStore = store.useStore
export const deleteGame = store.deleteGame

/**
 * Starts a game and returns its id. Pass a table (from an earlier game) to
 * seat the same players, in the same colors, for a rematch.
 */
export const addGame = (table: readonly Seat[] = [], targetScore = DEFAULT_TARGET_SCORE) =>
	store.addGame({
		rounds: 0,
		players: seatTable(table).map((p) => ({ ...p, scores: [] })),
		targetScore,
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players), game.targetScore)
}

/**
 * Returns the players who have won the game: once anyone's total reaches the
 * target score, the player with the highest total wins. A tie for the lead
 * means nobody has won yet, so the table plays another hand.
 */
export const getWinners = (game: NertzGame): ScoredNertzPlayer[] => {
	const players = scorePlayers(game)
	const reachedTarget = players.some((p) => p.total >= game.targetScore)
	if (!reachedTarget) return []

	const highest = Math.max(...players.map((p) => p.total))
	const leaders = players.filter((p) => p.total === highest)
	return leaders.length === 1 ? leaders : []
}

/** True when someone has reached the target but the lead is tied. */
export const isTiedAtTarget = (game: NertzGame) =>
	scorePlayers(game).some((p) => p.total >= game.targetScore) && getWinners(game).length === 0

export const isGameOver = (game: NertzGame) => getWinners(game).length > 0

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	const player: NertzPlayer = {
		...newPlayer(seat, game.players),
		// They sat out every round played before they joined.
		scores: Array<null>(game.rounds).fill(null),
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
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
			players: players.map((p) => ({ ...p, scores: p.scores.filter((_, i) => keep[i]) })),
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
	const game = getGame(id)
	if (!game) return

	validateScores(scores, game)
	if (isGameOver(game)) throw new Error('This game is already over')

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds + 1,
		players: g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] })),
	}))
}

/**
 * Replaces the scores of round `round` (1-based). `scores` lines up with the
 * players; a `null` keeps a player's entry blank (they sat that round out).
 */
export const editRound = (round: number, scores: (number | null)[], id: string) => {
	const game = getGame(id)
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
		players: g.players.map((p, i) => ({
			...p,
			scores: p.scores.map((s, r) => (r === round - 1 ? scores[i] : s)),
		})),
	}))
}

/** Removes round `round` (1-based) from the game; later rounds move up. */
export const deleteRound = (round: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds - 1,
		players: g.players.map((p) => ({
			...p,
			scores: p.scores.filter((_, r) => r !== round - 1),
		})),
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

/** The landing page's view of a game: its mini scoreboard, stats and rematch table. */
export const summarizeGame = (game: NertzGame): GameSummary => ({
	id: game.id,
	...gameTimes(game),
	players: scorePlayers(game).map(({ id, name, colorIndex, profileId, total }) => ({
		id,
		name,
		colorIndex,
		...profileField(profileId),
		score: total,
	})),
	winnerIds: getWinners(game).map((p) => p.id),
	progress:
		game.rounds === 0
			? 'Not started'
			: isTiedAtTarget(game)
				? `Tied after round ${game.rounds}`
				: `Round ${game.rounds} played`,
})
