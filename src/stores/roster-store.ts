import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { mapAndDateStorage, syncAcrossTabs } from '@/lib/persist-storage'
import { requestPersistentStorage } from '@/lib/persistent-storage'
import { PLAYER_COLOR_COUNT } from '@/lib/player-colors'

/**
 * Someone you play with often, saved once and picked at any game. Games keep
 * their own copy of the name (plus this id), so renaming or archiving a
 * player never rewrites a game that's already been played.
 */
export type Profile = {
	id: string
	name: string
	/** Their favorite player color; a game uses it when it's free at the table. */
	colorIndex: number
	/** An optional emoji shown on their avatar. */
	emoji?: string
	/** Archived players are hidden from pickers and groups but kept for old games. */
	archived: boolean
	createdAt: Date
}

/** A named roster of saved players, like "Family" or "Friday night". */
export type Group = {
	id: string
	name: string
	/** Saved player ids, in seating order. */
	playerIds: string[]
	createdAt: Date
}

export type RosterState = {
	players: Map<string, Profile>
	groups: Map<string, Group>
}

/** Emoji you can put on a player's avatar. */
export const AVATAR_EMOJI = [
	'🦊',
	'🐸',
	'🐙',
	'🦄',
	'🐼',
	'🐯',
	'🐵',
	'🦁',
	'🐨',
	'🐷',
	'🐰',
	'🐢',
	'🦖',
	'🐝',
	'🌮',
	'🍕',
	'🍩',
	'🌵',
	'🎲',
	'🃏',
	'⭐',
	'🔥',
	'🌈',
	'👑',
] as const

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

export const useRosterStore = create<RosterState>()(
	persist(() => ({ players: new Map<string, Profile>(), groups: new Map<string, Group>() }), {
		// Never change this key, or saved players and groups disappear.
		name: 'scoreboard-roster',
		version: STORE_VERSION,
		storage: mapAndDateStorage<RosterState>({ version: STORE_VERSION }),
	}),
)

// Another tab's saves show up here as they happen.
syncAcrossTabs(useRosterStore)

const state = () => useRosterStore.getState()

const save = (change: Partial<RosterState>) => {
	useRosterStore.setState(change)
	void requestPersistentStorage()
}

/** Saved players, active ones first, each list alphabetical. */
export const sortProfiles = (players: Iterable<Profile>) =>
	[...players].sort(
		(a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name),
	)

export const activeProfiles = (players: Map<string, Profile>) =>
	sortProfiles(players.values()).filter((p) => !p.archived)

/** Groups alphabetically. */
export const sortGroups = (groups: Map<string, Group>) =>
	[...groups.values()].sort((a, b) => a.name.localeCompare(b.name))

/** A group's saved players who aren't archived, in its order. */
export const groupMembers = (group: Group, players: Map<string, Profile>) =>
	group.playerIds.map((id) => players.get(id)).filter((p): p is Profile => !!p && !p.archived)

export type ProfileFields = { name: string; colorIndex: number; emoji?: string }

/** Trims and checks a player's name; throws a message to show if it's blank or taken. */
const checkProfileName = (name: string, exceptId?: string) => {
	const trimmed = name.trim()
	if (trimmed === '') throw new Error('Enter a name')
	if (trimmed.length > 30) throw new Error('Keep it to 30 characters or fewer')
	const lower = trimmed.toLowerCase()
	const taken = [...state().players.values()].find(
		(p) => p.id !== exceptId && p.name.toLowerCase() === lower,
	)
	if (taken) {
		throw new Error(
			taken.archived
				? `${taken.name} is archived. Restore them from the Players page.`
				: `You already have a player called ${taken.name}`,
		)
	}
	return trimmed
}

const checkColor = (colorIndex: number) =>
	Number.isInteger(colorIndex) && colorIndex >= 0 && colorIndex < PLAYER_COLOR_COUNT
		? colorIndex
		: 0

/** The first color no active saved player has, so new players spread out. */
export const suggestColor = () => {
	const counts = Array<number>(PLAYER_COLOR_COUNT).fill(0)
	for (const p of state().players.values())
		if (!p.archived) counts[p.colorIndex % PLAYER_COLOR_COUNT]++
	return counts.indexOf(Math.min(...counts))
}

/** Saves a new player and returns them. */
export const addProfile = ({ name, colorIndex, emoji }: ProfileFields): Profile => {
	const profile: Profile = {
		id: uuidv4(),
		name: checkProfileName(name),
		colorIndex: checkColor(colorIndex),
		...(emoji ? { emoji } : {}),
		archived: false,
		createdAt: new Date(),
	}
	const players = new Map(state().players)
	players.set(profile.id, profile)
	save({ players })
	return profile
}

/** Renames or restyles a saved player. Games already played keep the old name. */
export const updateProfile = (id: string, { name, colorIndex, emoji }: ProfileFields) => {
	const existing = state().players.get(id)
	if (!existing) throw new Error('That player is gone')
	const { emoji: _old, ...rest } = existing
	const players = new Map(state().players)
	players.set(id, {
		...rest,
		name: checkProfileName(name, id),
		colorIndex: checkColor(colorIndex),
		...(emoji ? { emoji } : {}),
	})
	save({ players })
}

/** Hides a player from pickers (or brings them back). Their games stay as they are. */
export const setArchived = (id: string, archived: boolean) => {
	const existing = state().players.get(id)
	if (!existing) return
	const players = new Map(state().players)
	players.set(id, { ...existing, archived })
	save({ players })
}

/**
 * Forgets a saved player for good and takes them out of every group. Their
 * past games still show the name they played under.
 */
export const deleteProfile = (id: string) => {
	const players = new Map(state().players)
	players.delete(id)
	const groups = new Map(
		[...state().groups].map(([groupId, g]) => [
			groupId,
			{ ...g, playerIds: g.playerIds.filter((p) => p !== id) },
		]),
	)
	save({ players, groups })
}

export type GroupFields = { name: string; playerIds: string[] }

const checkGroup = ({ name, playerIds }: GroupFields, exceptId?: string): GroupFields => {
	const trimmed = name.trim()
	if (trimmed === '') throw new Error('Give the group a name')
	if (trimmed.length > 30) throw new Error('Keep it to 30 characters or fewer')
	const lower = trimmed.toLowerCase()
	const taken = [...state().groups.values()].find(
		(g) => g.id !== exceptId && g.name.toLowerCase() === lower,
	)
	if (taken) throw new Error(`You already have a group called ${taken.name}`)
	const ids = [...new Set(playerIds)].filter((id) => state().players.has(id))
	if (ids.length < 2) throw new Error('Pick at least two players')
	return { name: trimmed, playerIds: ids }
}

export const addGroup = (fields: GroupFields): Group => {
	const group: Group = { id: uuidv4(), ...checkGroup(fields), createdAt: new Date() }
	const groups = new Map(state().groups)
	groups.set(group.id, group)
	save({ groups })
	return group
}

export const updateGroup = (id: string, fields: GroupFields) => {
	const existing = state().groups.get(id)
	if (!existing) throw new Error('That group is gone')
	const groups = new Map(state().groups)
	groups.set(id, { ...existing, ...checkGroup(fields, id) })
	save({ groups })
}

export const deleteGroup = (id: string) => {
	const groups = new Map(state().groups)
	groups.delete(id)
	save({ groups })
}

/** Finds an active saved player by name, ignoring case and spaces at the ends. */
export const findProfileByName = (name: string) => {
	const lower = name.trim().toLowerCase()
	if (lower === '') return undefined
	return [...state().players.values()].find((p) => !p.archived && p.name.toLowerCase() === lower)
}
