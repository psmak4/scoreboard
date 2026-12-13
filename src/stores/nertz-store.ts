import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'

type NertzPlayer = {
	name: string
	scores: Number[]
	total: number
}

type NertzGame = {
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

export const addRound = (scores: number[], id: string) => {
	const games = new Map(useNertzStore.getState().games)
	const game = games.get(id)
	if (!game) return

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
