import { create } from 'zustand'
import { persist, type PersistOptions } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import {
	backUpRaw,
	mapAndDateStorage,
	syncAcrossTabs,
	unreadableBackupKey,
} from '@/lib/persist-storage'
import { gameFromStorageKey, isCountedRound, track } from '@/lib/analytics'
import { requestPersistentStorage } from '@/lib/persistent-storage'
import { withCurrentName } from '@/lib/current-names'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'
import { useRosterStore } from '@/stores/roster-store'

/** What every saved game has, whatever it is. */
export type BaseGame = {
	id: string
	createdAt: Date
	/**
	 * When it was last changed: a score entered, fixed or removed, a player
	 * added, a rule changed. Lists sort by it, so a game picked back up comes
	 * first. Games saved before it existed start with `createdAt`.
	 */
	updatedAt: Date
	/** When it was won. Cleared if the win is undone (say, the last round deleted). */
	completedAt?: Date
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
	/**
	 * True once the game has a winner, so saving it can stamp `completedAt`.
	 * Pass an arrow (`(game) => isGameOver(game)`): it's only called on save.
	 */
	isFinished?: (game: G) => boolean
	/**
	 * How many rounds (hands, holes, turns each...) have a score in them, for
	 * anonymous usage counts: how far games get, never what was scored.
	 */
	roundsPlayed: (game: G) => number
}

/**
 * Fills in what older saves don't have: `updatedAt` starts as `createdAt`.
 * `completedAt` is left out; summaries fall back to `updatedAt` for it.
 */
export const withTimestamps = <G extends BaseGame>(game: G): G =>
	game.updatedAt instanceof Date ? game : { ...game, updatedAt: game.createdAt }

/** The timestamps a game's summary carries. */
export const gameTimes = (game: BaseGame) => ({
	createdAt: game.createdAt,
	updatedAt: game.updatedAt ?? game.createdAt,
	...(game.completedAt ? { completedAt: game.completedAt } : {}),
})

/** How many seats a game has, for usage counts (players or teams, whichever it keeps). */
const playerCount = (game: object): { players?: number } => {
	const seats = game as { players?: unknown; sides?: unknown; teams?: unknown }
	for (const list of [seats.players, seats.sides, seats.teams])
		if (Array.isArray(list) && list.length) return { players: list.length }
	return {}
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
	isFinished,
	roundsPlayed,
}: GameStoreOptions<G>) => {
	const useStore = create<GamesState<G>>()(
		persist(() => ({ games: new Map<string, G>() }), {
			name,
			version,
			...(migrate ? { migrate } : {}),
			storage: mapAndDateStorage<GamesState<G>>({ version }),
			merge: (persisted, current) => {
				const games = (persisted as Partial<GamesState<G>> | undefined)?.games
				if (!(games instanceof Map)) {
					// Something was saved, but not in a shape this code knows: keep a
					// copy before the store starts over and its next save replaces it.
					if (persisted !== undefined) backUpRaw(name, unreadableBackupKey(name))
					return current
				}
				return {
					...current,
					games: new Map([...games].map(([id, game]) => [id, withTimestamps(game)])),
				}
			},
		}),
	)

	// Another tab's saves show up here as they happen.
	syncAcrossTabs(useStore)

	const getGame = (id: string) => useStore.getState().games.get(id)

	/** How this game shows up in usage counts, like "nertz". */
	const analyticsGame = gameFromStorageKey(name)

	/** The furthest round counted per game, so undoing a score and entering it again counts once. */
	const furthestRound = new Map<string, number>()

	const countRounds = (game: G | undefined) => {
		try {
			return game ? roundsPlayed(game) : 0
		} catch {
			// Counting must never get in the way of saving.
			return 0
		}
	}

	/** Counts a round the first time a save gets that far. */
	const trackRound = (before: G | undefined, game: G, minutes: number) => {
		const furthest = Math.max(countRounds(before), furthestRound.get(game.id) ?? 0)
		const round = countRounds(game)
		if (round <= furthest) return
		furthestRound.set(game.id, round)
		if (isCountedRound(round))
			track('round_scored', { game: analyticsGame, ...playerCount(game), round, minutes })
	}

	/**
	 * Saves `game`, replacing any saved game with the same id, stamped with the
	 * time: `updatedAt` always, and `completedAt` when this save is the win.
	 */
	const saveGame = (game: G) => {
		const now = new Date()
		const stamped: G = { ...game, updatedAt: now }
		const before = getGame(game.id)
		const minutes = Math.round((now.getTime() - game.createdAt.getTime()) / 60_000)
		trackRound(before, stamped, minutes)
		if (isFinished) {
			let finished = false
			try {
				finished = isFinished(stamped)
			} catch {
				// A game that can't be scored isn't over; keep it saved anyway.
			}
			if (finished) stamped.completedAt = game.completedAt ?? now
			else delete stamped.completedAt
			if (finished && !before?.completedAt) {
				track('game_finished', {
					game: analyticsGame,
					...playerCount(stamped),
					rounds: countRounds(stamped),
					minutes,
				})
			}
		}
		const games = new Map(useStore.getState().games)
		games.set(game.id, stamped)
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
		const now = new Date()
		const game = { id: uuidv4(), createdAt: now, updatedAt: now, ...fields } as G
		saveGame(game)
		track('game_started', { game: analyticsGame, ...playerCount(game) })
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

/**
 * The seats for playing a game again: the same players in the same order and
 * colors, saved players under their current name (as the landing page's
 * Rematch shows them).
 */
export const playAgainTable = (players: readonly SeatedPlayer[]): Seat[] => {
	const roster = useRosterStore.getState().players
	return players.map((player) => {
		const { name, colorIndex, profileId } = withCurrentName(player, roster)
		return { name, colorIndex, ...profileField(profileId) }
	})
}
