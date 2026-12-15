import { create } from 'zustand'
import { persist, type PersistOptions } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { mapAndDateStorage } from '@/lib/persist-storage'
import { requestPersistentStorage } from '@/lib/persistent-storage'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'

/** What every saved game has, whatever it is. */
export type BaseGame = {
	id: string
	createdAt: Date
}

/** The persisted state of every game store: its saved games, by id. */
export type GamesState<G extends BaseGame> = {
	games: Map<string, G>
}

type GameStoreOptions<G extends BaseGame> = {
	/** The localStorage key. Never change it, or saved games disappear. */
	name: string
	/** Bump this and extend `migrate` whenever the saved shape changes. */
	version: number
	migrate?: PersistOptions<GamesState<G>>['migrate']
}

/**
 * A saved-games store for one game, persisted to localStorage, plus the
 * helpers every game needs to read and change its games. Each game's own
 * store file adds its rules on top.
 */
export const createGameStore = <G extends BaseGame>({
	name,
	version,
	migrate,
}: GameStoreOptions<G>) => {
	const useStore = create<GamesState<G>>()(
		persist(() => ({ games: new Map<string, G>() }), {
			name,
			version,
			...(migrate ? { migrate } : {}),
			storage: mapAndDateStorage<GamesState<G>>(),
		}),
	)

	const getGame = (id: string) => useStore.getState().games.get(id)

	/** Saves `game`, replacing any saved game with the same id. */
	const saveGame = (game: G) => {
		const games = new Map(useStore.getState().games)
		games.set(game.id, game)
		useStore.setState({ games })
		void requestPersistentStorage()
	}

	/** Runs `update` on the saved game and saves the result. Does nothing if it's gone. */
	const updateGame = (id: string, update: (game: G) => G) => {
		const game = getGame(id)
		if (!game) return
		saveGame(update(game))
	}

	/** Starts a new game with a fresh id and today's date, and returns its id. */
	const addGame = (fields: Omit<G, keyof BaseGame>) => {
		const game = { id: uuidv4(), createdAt: new Date(), ...fields } as G
		saveGame(game)
		return game.id
	}

	const deleteGame = (id: string) => {
		const games = new Map(useStore.getState().games)
		games.delete(id)
		useStore.setState({ games })
	}

	return { useStore, getGame, saveGame, updateGame, addGame, deleteGame }
}

type SeatedPlayer = { name: string; colorIndex: number; profileId?: string }

/**
 * Someone taking a seat: a typed name, or a saved player (with their id and
 * favorite color). Games keep the name as it was, so renaming a saved player
 * later never rewrites this game.
 */
export type Seat = { name: string; colorIndex?: number; profileId?: string }

/**
 * Checks a new player's name against the table and returns it trimmed.
 * Throws a message to show the user if it's blank or already taken.
 */
export const checkNewPlayerName = (name: string, players: readonly { name: string }[]) => {
	const trimmedName = name.trim()
	if (trimmedName === '') throw new Error('Enter a name')

	const lowerName = trimmedName.toLowerCase()
	const existing = players.find((p) => p.name.toLowerCase() === lowerName)
	if (existing) throw new Error(`${existing.name} is already in this game`)

	return trimmedName
}

/** The first color nobody at the table has, so each player keeps theirs. */
export const nextColorIndex = (players: readonly SeatedPlayer[], preferred?: number) => {
	const used = new Set(players.map((p) => p.colorIndex))
	if (preferred !== undefined && !used.has(preferred)) return preferred
	const free = Array.from({ length: PLAYER_COLOR_COUNT }, (_, i) => i).find((i) => !used.has(i))
	return free ?? players.length % PLAYER_COLOR_COUNT
}

/** Only keeps `profileId` when there is one, so guests' saved shape is unchanged. */
export const profileField = (profileId: string | undefined) => (profileId ? { profileId } : {})

/**
 * A new player's id, trimmed name and color (plus their saved player id, if
 * any), checked against the table. Spread it into the game's own player shape.
 */
export const newPlayer = (seat: string | Seat, players: readonly SeatedPlayer[]) => {
	const { name, colorIndex, profileId } = typeof seat === 'string' ? { name: seat } : seat
	if (profileId) {
		const already = players.find((p) => p.profileId === profileId)
		if (already) throw new Error(`${already.name} is already in this game`)
	}
	return {
		id: uuidv4(),
		name: checkNewPlayerName(name, players),
		colorIndex: nextColorIndex(players, colorIndex),
		...profileField(profileId),
	}
}

/**
 * Seats a whole table at once (a rematch, or a group): fresh ids, names and
 * colors as given, saved player ids kept.
 */
export const seatTable = (table: readonly Seat[]) => {
	const seated: { id: string; name: string; colorIndex: number; profileId?: string }[] = []
	for (const seat of table) {
		seated.push({
			id: uuidv4(),
			name: seat.name,
			colorIndex: nextColorIndex(seated, seat.colorIndex),
			...profileField(seat.profileId),
		})
	}
	return seated
}
