import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'

export type NertzPlayer = {
	id: string
	name: string
	scores: number[]
	total: number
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

/** Bump this and extend `migrate` below whenever the persisted shape changes. */
const STORE_VERSION = 1

/**
 * Brings saved state from an older version up to date.
 * v0 -> v1: players had no id (they were keyed by name), so give each one an id.
 */
const migrate = (persistedState: unknown, version: number) => {
	const state = persistedState as NertzState
	if (version < 1 && state?.games instanceof Map) {
		const games = new Map<string, NertzGame>()
		for (const [gameId, game] of state.games) {
			games.set(gameId, {
				...game,
				players: game.players.map((p) => ({ ...p, id: p.id ?? uuidv4() })),
			})
		}
		return { ...state, games }
	}
	return state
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

export const addGame = () => {
	const newGame: NertzGame = {
		id: uuidv4(),
		createdAt: new Date(),
		rounds: 0,
		players: [],
		targetScore: 100,
	}

	// Clone the Map before setting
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

export const addPlayer = (name: string, id: string) => {
	const games = new Map(useNertzStore.getState().games)
	const game = games.get(id)
	if (!game) return

	const trimmedName = name.trim()
	if (trimmedName === '') throw new Error('Enter a name')

	const lowerName = trimmedName.toLowerCase()
	const existing = game.players.find((p) => p.name.toLowerCase() === lowerName)
	if (existing) throw new Error(`${existing.name} is already in this game`)

	const newPlayer: NertzPlayer = {
		id: uuidv4(),
		name: trimmedName,
		scores: [],
		total: 0,
	}

	// Create a new game object AND a new players array
	games.set(id, {
		...game,
		players: [...game.players, newPlayer],
	})

	useNertzStore.setState({ games })
}

export const deletePlayer = (playerId: string, id: string) => {
	const games = new Map(useNertzStore.getState().games)
	const game = games.get(id)
	if (!game) return

	// Create a new game object with the filtered players array
	games.set(id, {
		...game,
		players: game.players.filter((p) => p.id !== playerId),
	})

	useNertzStore.setState({ games })
}

/**
 * Returns the players who have won the game: once anyone's total reaches the
 * target score, the player(s) with the highest total win. Empty while the game
 * is still going.
 */
export const getWinners = (game: NertzGame): NertzPlayer[] => {
	const reachedTarget = game.players.some((p) => p.total >= game.targetScore)
	if (!reachedTarget) return []

	const highest = Math.max(...game.players.map((p) => p.total))
	return game.players.filter((p) => p.total === highest)
}

export const addRound = (scores: number[], id: string) => {
	const games = new Map(useNertzStore.getState().games)
	const game = games.get(id)
	if (!game) return

	if (scores.length !== game.players.length || scores.some((s) => !Number.isFinite(s))) {
		throw new Error('Enter a score for every player')
	}
	if (getWinners(game).length > 0) throw new Error('This game is already over')

	// Map over players to create new player and scores references
	const updatedPlayers = game.players.map((player, index) => {
		const score = scores[index]
		return {
			...player,
			scores: [...player.scores, score],
			total: player.total + score,
		}
	})

	games.set(id, {
		...game,
		rounds: game.rounds + 1,
		players: updatedPlayers,
	})

	useNertzStore.setState({ games })
}
