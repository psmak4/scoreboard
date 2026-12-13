import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'
import { mapAndDateStorage } from '@/lib/persist-storage'

/** One side of the board: a single player, or a team of two sharing a peg. */
export type CribbagePlayer = {
	id: string
	name: string
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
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
	players: CribbagePlayer[]
	/** Every peg move in the order it happened, so totals and the winner are derived. */
	pegs: CribbagePeg[]
}

type CribbageState = {
	games: Map<string, CribbageGame>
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

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

export const useCribbageStore = create<CribbageState>()(
	persist(
		() => ({
			games: new Map<string, CribbageGame>(),
		}),
		{
			name: 'scoreboard-cribbage-games',
			version: STORE_VERSION,
			storage: mapAndDateStorage<CribbageState>(),
		},
	),
)

/** Runs `update` on a copy of the game and saves the result. */
const updateGame = (id: string, update: (game: CribbageGame) => CribbageGame) => {
	const games = new Map(useCribbageStore.getState().games)
	const game = games.get(id)
	if (!game) return

	games.set(id, update(game))
	useCribbageStore.setState({ games })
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

export const addGame = () => {
	const newGame: CribbageGame = {
		id: uuidv4(),
		createdAt: new Date(),
		players: [],
		pegs: [],
	}

	const games = new Map(useCribbageStore.getState().games)
	games.set(newGame.id, newGame)
	useCribbageStore.setState({ games })

	return newGame.id
}

export const deleteGame = (id: string) => {
	const games = new Map(useCribbageStore.getState().games)
	games.delete(id)

	useCribbageStore.setState({ games })
}

export const addPlayer = (name: string, id: string) => {
	const game = useCribbageStore.getState().games.get(id)
	if (!game) return

	// It's a race, so nobody can start partway around the board.
	if (game.pegs.length > 0) {
		throw new Error('Players can only join before anyone scores.')
	}
	if (game.players.length >= MAX_SIDES) {
		throw new Error(`Cribbage has at most ${MAX_SIDES} pegs. Play in teams for four or six.`)
	}

	const trimmedName = name.trim()
	if (trimmedName === '') throw new Error('Enter a name')

	const lowerName = trimmedName.toLowerCase()
	const existing = game.players.find((p) => p.name.toLowerCase() === lowerName)
	if (existing) throw new Error(`${existing.name} is already in this game`)

	// The first color nobody at the table has, so each player keeps theirs.
	const used = new Set(game.players.map((p) => p.colorIndex))
	const free = Array.from({ length: PLAYER_COLOR_COUNT }, (_, i) => i).find((i) => !used.has(i))

	const newPlayer: CribbagePlayer = {
		id: uuidv4(),
		name: trimmedName,
		colorIndex: free ?? game.players.length % PLAYER_COLOR_COUNT,
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, newPlayer] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = useCribbageStore.getState().games.get(id)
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
}

/** Moves a player's peg forward. */
export const addPeg = (playerId: string, points: number, id: string) => {
	const game = useCribbageStore.getState().games.get(id)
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
	const game = useCribbageStore.getState().games.get(id)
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
