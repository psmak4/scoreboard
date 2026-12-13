import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'

type NertzPlayer = {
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

export const useNertzStore = create<NertzState>()(
	persist(
		() => ({
			games: new Map<string, NertzGame>(),
		}),
		{
			name: 'scoreboard-nertz-games',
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
				reviver: (_key, value: any) => {
					if (value && value.__type === 'Map') {
						return new Map(value.value)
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

	const player = game.players.find((p) => p.name === name)
	if (player) throw new Error('A player with that name already exists')

	const newPlayer: NertzPlayer = {
		name,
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

export const deletePlayer = (name: string, id: string) => {
	const games = new Map(useNertzStore.getState().games)
	const game = games.get(id)
	if (!game) return

	// Create a new game object with the filtered players array
	games.set(id, {
		...game,
		players: game.players.filter((p) => p.name !== name),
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
