import { v4 as uuidv4 } from 'uuid'
import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import { type GameSummary, oldestFirst, newestFirst } from '@/lib/game-summary'

export type FarklePlayer = {
	id: string
	name: string
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

/**
 * One turn, as the table called it: the points banked, or 0 for a Farkle.
 * Totals, penalties, the final round and the winner are all worked out by
 * replaying the turns in order, so editing or deleting any turn just works.
 */
export type FarkleTurn = {
	id: string
	playerId: string
	points: number
}

/** The table's house rules. Each game keeps its own, and new games copy the last one's. */
export type FarkleRules = {
	/** Reaching this triggers the final round. */
	targetScore: number
	/** The fewest points a player's first banked turn needs; 0 means no minimum. */
	minToBoard: number
	/** Points lost on every third Farkle in a row; 0 means no penalty. */
	farklePenalty: number
}

export type FarkleGame = FarkleRules & {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** Seat order, which is also turn order. */
	players: FarklePlayer[]
	/** Every turn, oldest first. */
	turns: FarkleTurn[]
}

export const DEFAULT_RULES: FarkleRules = {
	targetScore: 10000,
	minToBoard: 500,
	farklePenalty: 0,
}

/** The penalty players turn on, when they do. */
export const STANDARD_FARKLE_PENALTY = 1000
/** Farkles in a row that cost the penalty. */
export const FARKLES_FOR_PENALTY = 3
/** Every Farkle score is a multiple of this. */
export const POINT_STEP = 50
export const MAX_TURN_POINTS = 50000
export const MIN_TARGET_SCORE = 1000
export const MAX_TARGET_SCORE = 100000

const store = createGameStore<FarkleGame>({
	name: 'scoreboard-farkle-games',
	version: 1,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	// A round is one turn each, so the player with the most turns sets it.
	roundsPlayed: (game) =>
		Math.max(
			0,
			...game.players.map((p) => game.turns.filter((t) => t.playerId === p.id).length),
		),
})
const { getGame, updateGame } = store

export const useFarkleStore = store.useStore
export const deleteGame = store.deleteGame

/** The rules of the newest saved game, so a table's house rules carry over. */
const lastRules = (): FarkleRules => {
	const newest = newestFirst(useFarkleStore.getState().games.values())[0]
	if (!newest) return { ...DEFAULT_RULES }
	const { targetScore, minToBoard, farklePenalty } = newest
	return { targetScore, minToBoard, farklePenalty }
}

/**
 * Starts a game and returns its id, with the house rules of the last game
 * played. Pass a table (from an earlier game or a group) to seat those players.
 */
export const addGame = (table: readonly Seat[] = [], rules: FarkleRules = lastRules()) =>
	store.addGame({ ...rules, players: seatTable(table), turns: [] })

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	if (!game) return undefined
	const { targetScore, minToBoard, farklePenalty } = game
	return addGame(playAgainTable(game.players), { targetScore, minToBoard, farklePenalty })
}

export type PlayerTally = {
	total: number
	/** Turns taken, banked or not. */
	turns: number
	farkles: number
	/** Farkles in a row right now; resets on a bank or a penalty. */
	streak: number
	/** How many times the three-Farkle penalty hit them. */
	penalties: number
	/** True once they've banked a turn (and made the minimum to get on the board). */
	onBoard: boolean
	/** Their highest banked turn. */
	bestTurn: number
}

/** What happened on one turn, once the house rules are applied. */
export type TurnResult = FarkleTurn & {
	/** Their nth turn, from 1. */
	number: number
	/** Points lost to the three-Farkle penalty on this turn (0 or more). */
	penalty: number
	/** Their total after it. */
	total: number
}

export type FarkleTally = {
	byPlayer: Map<string, PlayerTally>
	turns: TurnResult[]
	/** Who reached the target first, setting off the final round. */
	triggeredBy: FarklePlayer | null
	/** Players still owed a final turn, in seat order. Empty before and after the final round. */
	finalTurnsLeft: FarklePlayer[]
	isOver: boolean
	/** Highest total once the final round is done; several on a tie. */
	winners: FarklePlayer[]
}

const emptyTally = (): PlayerTally => ({
	total: 0,
	turns: 0,
	farkles: 0,
	streak: 0,
	penalties: 0,
	onBoard: false,
	bestTurn: 0,
})

/** Replays every turn under the game's house rules. */
export const tallyGame = (game: FarkleGame): FarkleTally => {
	const byPlayer = new Map(game.players.map((p) => [p.id, emptyTally()]))
	const turns: TurnResult[] = []
	let triggeredBy: FarklePlayer | null = null
	const tookFinalTurn = new Set<string>()

	for (const turn of game.turns) {
		const tally = byPlayer.get(turn.playerId)
		if (!tally) continue
		tally.turns += 1
		let penalty = 0
		if (turn.points === 0) {
			tally.farkles += 1
			tally.streak += 1
			if (game.farklePenalty > 0 && tally.streak >= FARKLES_FOR_PENALTY) {
				penalty = game.farklePenalty
				tally.total -= penalty
				tally.penalties += 1
				tally.streak = 0
			}
		} else {
			tally.total += turn.points
			tally.streak = 0
			tally.onBoard = true
			tally.bestTurn = Math.max(tally.bestTurn, turn.points)
		}
		turns.push({ ...turn, number: tally.turns, penalty, total: tally.total })

		if (triggeredBy) {
			tookFinalTurn.add(turn.playerId)
		} else if (tally.total >= game.targetScore) {
			triggeredBy = game.players.find((p) => p.id === turn.playerId) ?? null
		}
	}

	const finalTurnsLeft = triggeredBy
		? game.players.filter((p) => p.id !== triggeredBy.id && !tookFinalTurn.has(p.id))
		: []
	const isOver = triggeredBy !== null && finalTurnsLeft.length === 0
	let winners: FarklePlayer[] = []
	if (isOver) {
		const best = Math.max(...game.players.map((p) => byPlayer.get(p.id)!.total))
		winners = game.players.filter((p) => byPlayer.get(p.id)!.total === best)
	}

	return { byPlayer, turns, triggeredBy, finalTurnsLeft, isOver, winners }
}

export const getWinners = (game: FarkleGame) => tallyGame(game).winners
export const isGameOver = (game: FarkleGame) => tallyGame(game).isOver

/**
 * Whose turn it is: the next seat after whoever went last. In the final round,
 * the next seat still owed a final turn. Nobody once the game is over.
 */
export const nextPlayer = (game: FarkleGame, tally = tallyGame(game)): FarklePlayer | null => {
	if (tally.isOver || game.players.length === 0) return null
	const last = game.turns[game.turns.length - 1]
	const lastSeat = last ? game.players.findIndex((p) => p.id === last.playerId) : -1
	const owed = tally.triggeredBy ? new Set(tally.finalTurnsLeft.map((p) => p.id)) : null
	for (let step = 1; step <= game.players.length; step++) {
		const player = game.players[(lastSeat + step) % game.players.length]
		if (!owed || owed.has(player.id)) return player
	}
	return null
}

const formatPoints = (n: number) => n.toLocaleString('en-US')

/** Throws a message to show the user if these points can't be banked by this player now. */
const checkPoints = (points: number, tally: PlayerTally | undefined, game: FarkleGame) => {
	if (!Number.isInteger(points) || points < 0) {
		throw new Error('Enter the points banked, or tap Farkle.')
	}
	if (points === 0) return
	if (points % POINT_STEP !== 0) {
		throw new Error(`Farkle points come in steps of ${POINT_STEP}.`)
	}
	if (points > MAX_TURN_POINTS) {
		throw new Error(`One turn can bank at most ${formatPoints(MAX_TURN_POINTS)}.`)
	}
	if (game.minToBoard > 0 && !tally?.onBoard && points < game.minToBoard) {
		throw new Error(
			`It takes ${formatPoints(game.minToBoard)} in one turn to get on the board.`,
		)
	}
}

/** Logs a turn: `points` banked, or 0 for a Farkle. */
export const addTurn = (playerId: string, points: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	const tally = tallyGame(game)
	if (tally.isOver) throw new Error('This game is already over')
	if (!game.players.some((p) => p.id === playerId)) throw new Error("That player isn't here")
	if (tally.triggeredBy && !tally.finalTurnsLeft.some((p) => p.id === playerId)) {
		throw new Error('They’ve already had their final turn.')
	}
	checkPoints(points, tally.byPlayer.get(playerId), game)

	updateGame(id, (g) => ({ ...g, turns: [...g.turns, { id: uuidv4(), playerId, points }] }))
}

/** Changes what a turn scored; it's checked against the table as it stood then. */
export const editTurn = (turnId: string, points: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	const index = game.turns.findIndex((t) => t.id === turnId)
	if (index < 0) throw new Error("That turn doesn't exist")
	const before = tallyGame({ ...game, turns: game.turns.slice(0, index) })
	checkPoints(points, before.byPlayer.get(game.turns[index].playerId), game)

	updateGame(id, (g) => ({
		...g,
		turns: g.turns.map((t) => (t.id === turnId ? { ...t, points } : t)),
	}))
}

export const deleteTurn = (turnId: string, id: string) =>
	updateGame(id, (g) => ({ ...g, turns: g.turns.filter((t) => t.id !== turnId) }))

/** Seats a player at the end of the turn order. Not once the final round starts. */
export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (tallyGame(game).triggeredBy) {
		throw new Error('The final round has started, so nobody new can join.')
	}
	const player: FarklePlayer = newPlayer(seat, game.players)
	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

/** Removes a player and their turns. */
export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")
	updateGame(id, (g) => ({
		...g,
		players: g.players.filter((p) => p.id !== playerId),
		turns: g.turns.filter((t) => t.playerId !== playerId),
	}))
}

/** Changes the house rules. Totals and the final round are recounted from every turn. */
export const setRules = (rules: FarkleRules, id: string) => {
	const { targetScore, minToBoard, farklePenalty } = rules
	const whole = (n: number) => Number.isInteger(n) && n % POINT_STEP === 0
	if (!whole(targetScore) || targetScore < MIN_TARGET_SCORE || targetScore > MAX_TARGET_SCORE) {
		throw new Error(
			`Play to between ${formatPoints(MIN_TARGET_SCORE)} and ${formatPoints(MAX_TARGET_SCORE)}, in steps of ${POINT_STEP}.`,
		)
	}
	if (!whole(minToBoard) || minToBoard < 0 || minToBoard > 5000) {
		throw new Error(
			`The minimum to get on the board is 0 (none) to 5,000, in steps of ${POINT_STEP}.`,
		)
	}
	if (!whole(farklePenalty) || farklePenalty < 0 || farklePenalty > 5000) {
		throw new Error(`The penalty is 0 (none) to 5,000, in steps of ${POINT_STEP}.`)
	}
	updateGame(id, (g) => ({ ...g, targetScore, minToBoard, farklePenalty }))
}

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: FarkleGame): GameSummary => {
	const tally = tallyGame(game)
	const rounds = Math.max(0, ...[...tally.byPlayer.values()].map((t) => t.turns))
	return {
		id: game.id,
		...gameTimes(game),
		players: game.players.map(({ id, name, colorIndex, profileId }) => ({
			id,
			name,
			colorIndex,
			...profileField(profileId),
			score: tally.byPlayer.get(id)!.total,
		})),
		winnerIds: tally.winners.map((p) => p.id),
		progress:
			game.turns.length === 0
				? `To ${formatPoints(game.targetScore)} · Not started`
				: tally.triggeredBy && !tally.isOver
					? `Final round · ${tally.triggeredBy.name} hit ${formatPoints(game.targetScore)}`
					: `Round ${rounds} played`,
	}
}

export type FarkleRecords = {
	/** The biggest turn ever banked, and who banked it (the first to do it). */
	bestTurn: { name: string; colorIndex: number; points: number } | null
	/** Farkles rolled across every saved game. */
	farkles: number
}

/** Farkle's own Hall of fame records, over every saved game, finished or not. */
export const getRecords = (games: Iterable<FarkleGame>): FarkleRecords => {
	let bestTurn: FarkleRecords['bestTurn'] = null
	let farkles = 0
	for (const game of oldestFirst(games)) {
		for (const turn of game.turns) {
			if (turn.points === 0) {
				farkles += 1
				continue
			}
			if (bestTurn && turn.points <= bestTurn.points) continue
			const player = game.players.find((p) => p.id === turn.playerId)
			if (player)
				bestTurn = { name: player.name, colorIndex: player.colorIndex, points: turn.points }
		}
	}
	return { bestTurn, farkles }
}
