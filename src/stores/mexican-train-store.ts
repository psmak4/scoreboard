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

export type MexicanTrainPlayer = {
	id: string
	name: string
	/** The pips left in their hand each round, so `scores[i]` is round i + 1. 0 = went out. */
	scores: number[]
	/** Always the sum of `scores`; recomputed on every change, never edited directly. */
	total: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type MexicanTrainGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** The set's highest double, like 12 for a double-12 set. Round 1's engine is this double. */
	highestDouble: number
	/** How many rounds the game lasts. Each one starts on the next double down. */
	roundCount: number
	/** What a double-blank left in a hand is worth: 0 (standard) or 50. Shown as a reminder. */
	doubleBlank: number
	/** How many rounds have been scored so far. */
	roundsPlayed: number
	players: MexicanTrainPlayer[]
}

/** The domino sets people actually own. Double-12 is the standard for Mexican Train. */
export const SETS = [6, 9, 12, 15, 18] as const
export const DEFAULT_HIGHEST_DOUBLE = 12
export const DOUBLE_BLANK_VALUES = [0, 50] as const

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 8

/** Every pip in a double-n set: each number shows up n + 2 times. */
export const setPips = (highestDouble: number) =>
	(highestDouble * (highestDouble + 1) * (highestDouble + 2)) / 2

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

/** A full game plays every double from the highest down to double-blank. */
export const fullRoundCount = (highestDouble: number) => highestDouble + 1

/** The engine (starting) double of round `round` (1-based): 12, 11, 10... down to 0. */
export const engineDouble = (game: Pick<MexicanTrainGame, 'highestDouble'>, round: number) =>
	game.highestDouble - (round - 1)

const withTotals = (players: MexicanTrainPlayer[]) =>
	players.map((p) => ({ ...p, total: p.scores.reduce((sum, s) => sum + s, 0) }))

const store = createGameStore<MexicanTrainGame>({
	name: 'scoreboard-mexican-train-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.roundsPlayed,
})
const { getGame, updateGame } = store

export const useMexicanTrainStore = store.useStore
export const deleteGame = store.deleteGame

export type MexicanTrainSetup = Pick<
	MexicanTrainGame,
	'highestDouble' | 'roundCount' | 'doubleBlank'
>

export const DEFAULT_SETUP: MexicanTrainSetup = {
	highestDouble: DEFAULT_HIGHEST_DOUBLE,
	roundCount: fullRoundCount(DEFAULT_HIGHEST_DOUBLE),
	doubleBlank: 0,
}

/** Throws a message to show the user if the setup isn't allowed. */
const validateSetup = ({ highestDouble, roundCount, doubleBlank }: MexicanTrainSetup) => {
	if (!(SETS as readonly number[]).includes(highestDouble)) {
		throw new Error(`Pick a domino set: double-${SETS.join(', double-')}.`)
	}
	const max = fullRoundCount(highestDouble)
	if (!Number.isInteger(roundCount) || roundCount < 1 || roundCount > max) {
		throw new Error(`A double-${highestDouble} set plays 1 to ${max} rounds.`)
	}
	if (!(DOUBLE_BLANK_VALUES as readonly number[]).includes(doubleBlank)) {
		throw new Error('The double-blank is worth 0 or 50.')
	}
}

/** Starts a game; given a table (for a rematch), seats those players in their colors. */
export const addGame = (table: readonly Seat[] = [], setup: MexicanTrainSetup = DEFAULT_SETUP) => {
	validateSetup(setup)
	return store.addGame({
		...setup,
		roundsPlayed: 0,
		players: seatTable(table).map((p) => ({ ...p, scores: [], total: 0 })),
	})
}

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return (
		game &&
		addGame(playAgainTable(game.players), {
			highestDouble: game.highestDouble,
			roundCount: game.roundCount,
			doubleBlank: game.doubleBlank,
		})
	)
}

export const isGameOver = (game: MexicanTrainGame) =>
	game.players.length > 0 && game.roundsPlayed >= game.roundCount

/** Once the last round is scored, everyone with the lowest total wins; ties share the win. */
export const getWinners = (game: MexicanTrainGame): MexicanTrainPlayer[] => {
	if (!isGameOver(game)) return []

	const lowest = Math.min(...game.players.map((p) => p.total))
	return game.players.filter((p) => p.total === lowest)
}

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// Low score wins, so someone who skipped rounds would be ahead for free.
	if (game.roundsPlayed > 0) {
		throw new Error('Players can only join before the first round is scored.')
	}
	if (game.players.length >= MAX_PLAYERS) {
		throw new Error(`Mexican Train seats at most ${MAX_PLAYERS} players.`)
	}

	const player: MexicanTrainPlayer = {
		...newPlayer(seat, game.players),
		scores: [],
		total: 0,
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// With nobody left, the rounds played go with them.
		return { ...g, roundsPlayed: players.length === 0 ? 0 : g.roundsPlayed, players }
	})
}

/**
 * The most one hand can be worth in round `round` (1-based): every tile in the
 * set except the engine in the middle, plus 50 for the double-blank when the
 * table scores it that way.
 */
export const maxHandPips = (game: MexicanTrainGame, round: number) =>
	setPips(game.highestDouble) - 2 * engineDouble(game, round) + (game.doubleBlank === 50 ? 50 : 0)

/** Throws a message to show the user if round `round` (1-based) couldn't have scored this way. */
const validateScores = (scores: number[], round: number, game: MexicanTrainGame) => {
	if (scores.length !== game.players.length || scores.some((s) => !Number.isInteger(s))) {
		throw new Error('Enter the pips left for every player (0 if they went out).')
	}
	const max = maxHandPips(game, round)
	if (scores.some((s) => s < 0 || s > max)) {
		throw new Error(
			`Each hand must be between 0 and ${max} pips, everything in a double-${game.highestDouble} set but the engine.`,
		)
	}
}

export const addRound = (scores: number[], id: string) => {
	const game = getGame(id)
	if (!game) return

	validateScores(scores, game.roundsPlayed + 1, game)
	if (isGameOver(game)) throw new Error('This game is already over')

	updateGame(id, (g) => ({
		...g,
		roundsPlayed: g.roundsPlayed + 1,
		players: withTotals(g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] }))),
	}))
}

/** Replaces the scores of round `round` (1-based); `scores` lines up with the players. */
export const editRound = (round: number, scores: number[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.roundsPlayed) throw new Error("That round doesn't exist")

	validateScores(scores, round, game)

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

/** Removes round `round` (1-based); later rounds move up, onto the next double. */
export const deleteRound = (round: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.roundsPlayed) throw new Error("That round doesn't exist")

	updateGame(id, (g) => ({
		...g,
		roundsPlayed: g.roundsPlayed - 1,
		players: withTotals(
			g.players.map((p) => ({ ...p, scores: p.scores.filter((_, r) => r !== round - 1) })),
		),
	}))
}

/**
 * Changes the set, the number of rounds or the double-blank rule. The set only
 * changes before round 1 (every round's engine double comes from it), and the
 * game can't be shorter than the rounds already played.
 */
export const setSetup = (setup: MexicanTrainSetup, id: string) => {
	const game = getGame(id)
	if (!game) return

	validateSetup(setup)
	if (setup.highestDouble !== game.highestDouble && game.roundsPlayed > 0) {
		throw new Error('The domino set can only change before the first round is scored.')
	}
	if (setup.roundCount < game.roundsPlayed) {
		throw new Error(
			`${game.roundsPlayed} rounds are already played. Delete some first to play fewer.`,
		)
	}

	updateGame(id, (g) => ({ ...g, ...setup }))
}

/** "Double-12", or "Double-blank" for 0. */
export const doubleName = (n: number) => `Double-${n === 0 ? 'blank' : n}`

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: MexicanTrainGame): GameSummary => ({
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
		game.roundsPlayed === 0
			? `${game.roundCount} rounds · Not started`
			: `${game.roundsPlayed} of ${game.roundCount} rounds played`,
})

type RecordHolder = { name: string; colorIndex: number }

export type MexicanTrainRecords = {
	/** Who went out (0 pips) the most rounds, across every saved game; the first to get there on ties. */
	mostOut: (RecordHolder & { count: number }) | null
	/** The most pips anyone got stuck with in one round (the first to get it). */
	biggestHand: (RecordHolder & { score: number }) | null
	/** Rounds scored across every saved game. */
	roundsPlayed: number
}

/**
 * Mexican Train's own Hall of fame records, over every saved game. Players are
 * matched by saved player when they have one, else by name.
 */
export const getRecords = (games: Iterable<MexicanTrainGame>): MexicanTrainRecords => {
	const outs = new Map<string, RecordHolder & { count: number }>()
	let biggestHand: MexicanTrainRecords['biggestHand'] = null
	let roundsPlayed = 0
	for (const game of oldestFirst(games)) {
		roundsPlayed += game.roundsPlayed
		for (const { name, colorIndex, profileId, scores } of game.players) {
			const count = scores.slice(0, game.roundsPlayed).filter((s) => s === 0).length
			if (count === 0) continue
			const key = profileId ?? `name:${name.trim().toLowerCase()}`
			const prev = outs.get(key)
			outs.set(key, { name, colorIndex, count: (prev?.count ?? 0) + count })
		}
		for (let round = 0; round < game.roundsPlayed; round++) {
			for (const { name, colorIndex, scores } of game.players) {
				const score = scores[round]
				if (score > (biggestHand?.score ?? 0)) biggestHand = { name, colorIndex, score }
			}
		}
	}
	let mostOut: MexicanTrainRecords['mostOut'] = null
	for (const holder of outs.values()) {
		if (!mostOut || holder.count > mostOut.count) mostOut = holder
	}
	return { mostOut, biggestHand, roundsPlayed }
}
