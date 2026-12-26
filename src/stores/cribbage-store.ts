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
import { type GameSummary, newestFirst } from '@/lib/game-summary'

/** One side of the board: a single player, or a team of two sharing a peg. */
export type CribbagePlayer = {
	id: string
	name: string
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

/** One move of a peg: points scored while pegging, or for a hand or crib. */
export type CribbagePeg = {
	id: string
	playerId: string
	points: number
}

export type CribbageGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	players: CribbagePlayer[]
	/** Every peg move in the order it happened, so totals and the winner are derived. */
	pegs: CribbagePeg[]
}

/** Once around the board twice plus the game hole. */
export const WINNING_SCORE = 121
/** Losers who haven't passed this line when the game ends are skunked. */
export const SKUNK_LINE = 91
/** Losers who haven't passed this line are double skunked. */
export const DOUBLE_SKUNK_LINE = 61

/** Two or three players, or two (or three) teams that each share a peg. */
export const MAX_SIDES = 3

/** 29 is the best possible hand; nothing scores more in one go. */
export const MIN_PEG_POINTS = 1
export const MAX_PEG_POINTS = 29

/**
 * Counts no hand or crib can make, and no single pegging play gets near them.
 * (A "19 hand" is the table joke for zero.)
 */
export const IMPOSSIBLE_COUNTS: readonly number[] = [19, 25, 26, 27]

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<CribbageGame>({
	name: 'scoreboard-cribbage-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	// No rounds to go by, so every peg move counts.
	roundsPlayed: (game) => game.pegs.length,
})
const { getGame, updateGame } = store

export const useCribbageStore = store.useStore
export const deleteGame = store.deleteGame

/**
 * Starts a game and returns its id. Pass a table (from an earlier game) to
 * seat the same players, in the same colors, for a rematch.
 */
export const addGame = (table: readonly Seat[] = []) =>
	store.addGame({
		players: seatTable(table),
		pegs: [],
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players))
}

export type CribbageScore = {
	/** Where the front peg is, capped at 121. */
	total: number
	/** Where the back peg is: the total before their last move. */
	previous: number
	/** Points from their last move, if they've moved. */
	last?: number
}

/**
 * Plays the pegs back in order. The game ends the moment anyone reaches 121,
 * so `winnerId` is whoever got there first and `endsAt` is that peg's index.
 */
export const tallyPegs = (game: Pick<CribbageGame, 'players' | 'pegs'>) => {
	const scores = new Map<string, CribbageScore>(
		game.players.map((p) => [p.id, { total: 0, previous: 0 }]),
	)
	let winnerId: string | undefined
	let endsAt: number | undefined

	game.pegs.forEach((peg, index) => {
		const score = scores.get(peg.playerId)
		if (!score || winnerId) return
		const total = Math.min(score.total + peg.points, WINNING_SCORE)
		scores.set(peg.playerId, { total, previous: score.total, last: peg.points })
		if (total >= WINNING_SCORE) {
			winnerId = peg.playerId
			endsAt = index
		}
	})

	return { scores, winnerId, endsAt }
}

export type SkunkLevel = 'none' | 'skunk' | 'double'

export const skunkLevel = (total: number): SkunkLevel =>
	total < DOUBLE_SKUNK_LINE ? 'double' : total < SKUNK_LINE ? 'skunk' : 'none'

export const getWinner = (game: CribbageGame) => {
	const { winnerId } = tallyPegs(game)
	return game.players.find((p) => p.id === winnerId)
}

export const isGameOver = (game: CribbageGame) => getWinner(game) !== undefined

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// It's a race, so nobody can start partway around the board.
	if (game.pegs.length > 0) {
		throw new Error('Players can only join before anyone scores.')
	}
	if (game.players.length >= MAX_SIDES) {
		throw new Error(`Cribbage has at most ${MAX_SIDES} pegs. Play in teams for four or six.`)
	}

	const player: CribbagePlayer = newPlayer(seat, game.players)

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => ({
		...g,
		players: g.players.filter((p) => p.id !== playerId),
		pegs: g.pegs.filter((peg) => peg.playerId !== playerId),
	}))
}

/** Throws a message to show the user if the points aren't allowed. */
const validatePoints = (points: number) => {
	if (!Number.isInteger(points) || points < MIN_PEG_POINTS || points > MAX_PEG_POINTS) {
		throw new Error(`Enter a whole number from ${MIN_PEG_POINTS} to ${MAX_PEG_POINTS}.`)
	}
	if (IMPOSSIBLE_COUNTS.includes(points)) {
		throw new Error(
			points === 19
				? 'No hand counts 19. That’s cribbage slang for a zero.'
				: `No hand counts ${points}. After 24, only 28 and 29 are possible.`,
		)
	}
}

/** Moves a player's peg forward. */
export const addPeg = (playerId: string, points: number, id: string) => {
	const game = getGame(id)
	if (!game) return

	validatePoints(points)
	if (!game.players.some((p) => p.id === playerId)) throw new Error("That player isn't here")
	if (isGameOver(game)) throw new Error('This game is already over')

	updateGame(id, (g) => ({ ...g, pegs: [...g.pegs, { id: uuidv4(), playerId, points }] }))
}

/** Takes back the most recent peg move. */
export const undoLastPeg = (id: string) => {
	updateGame(id, (g) => ({ ...g, pegs: g.pegs.slice(0, -1) }))
}

/**
 * Fixes a peg move. If the fix would end the game before moves that came after
 * it, those moves couldn't have happened, so it's refused.
 */
export const editPeg = (pegId: string, points: number, playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return

	validatePoints(points)
	if (!game.players.some((p) => p.id === playerId)) throw new Error("That player isn't here")

	const pegs = game.pegs.map((peg) => (peg.id === pegId ? { ...peg, points, playerId } : peg))
	const { endsAt } = tallyPegs({ players: game.players, pegs })
	if (endsAt !== undefined && endsAt < pegs.length - 1) {
		throw new Error(
			'That would reach 121 before the later scores. Delete the later scores first.',
		)
	}

	updateGame(id, (g) => ({ ...g, pegs }))
}

/** Removes one peg move. Taking points away can't end the game sooner, so this is always safe. */
export const deletePeg = (pegId: string, id: string) => {
	updateGame(id, (g) => ({ ...g, pegs: g.pegs.filter((peg) => peg.id !== pegId) }))
}

/** The landing page's view of a game: its mini scoreboard, stats and rematch table. */
export const summarizeGame = (game: CribbageGame): GameSummary => {
	const { scores, winnerId } = tallyPegs(game)
	const totals = game.players.map((p) => scores.get(p.id)?.total ?? 0)
	const leaderTotal = Math.max(0, ...totals)

	return {
		id: game.id,
		...gameTimes(game),
		players: game.players.map(({ id, name, colorIndex, profileId }, i) => ({
			id,
			name,
			colorIndex,
			...profileField(profileId),
			score: totals[i],
		})),
		winnerIds: winnerId ? [winnerId] : [],
		progress:
			game.pegs.length === 0
				? 'Not started'
				: `Pegging · ${WINNING_SCORE - leaderTotal} to go`,
	}
}

export type Skunking = {
	gameId: string
	createdAt: Date
	winner: CribbagePlayer
	loser: CribbagePlayer
	level: Exclude<SkunkLevel, 'none'>
	/** Where the loser's peg stopped. */
	total: number
}

/** Every skunk in finished games, newest game first: one entry per skunked loser. */
export const findSkunkings = (games: Iterable<CribbageGame>): Skunking[] =>
	newestFirst(games).flatMap((game) => {
		const { scores, winnerId } = tallyPegs(game)
		const winner = game.players.find((p) => p.id === winnerId)
		if (!winner) return []
		return game.players.flatMap((loser): Skunking[] => {
			if (loser.id === winner.id) return []
			const total = scores.get(loser.id)?.total ?? 0
			const level = skunkLevel(total)
			if (level === 'none') return []
			return [{ gameId: game.id, createdAt: game.createdAt, winner, loser, level, total }]
		})
	})
