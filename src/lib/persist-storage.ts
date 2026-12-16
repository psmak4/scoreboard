import type { PersistStorage, StorageValue } from 'zustand/middleware'
import { reportNewerSave, reportSaved, reportSaveFailed } from '@/lib/save-status'

/** Where an unreadable save is copied before the app starts over, like `scoreboard-nertz-games:unreadable`. */
export const unreadableBackupKey = (name: string) => `${name}:unreadable`

/** Where a save is copied before it's migrated to a newer shape, like `scoreboard-nertz-games:v1`. */
export const preMigrationBackupKey = (name: string, version: number) => `${name}:v${version}`

/**
 * Copies a save's raw text to `backupKey`, so a later save can't lose it.
 * An existing copy of the same text is left alone; a different one is kept
 * too, under the same key plus the time (`...:unreadable:1765862400000`),
 * so a second problem never writes over the first copy.
 */
export const backUpRaw = (name: string, backupKey: string) => {
	try {
		const raw = localStorage.getItem(name)
		if (raw === null) return
		const existing = localStorage.getItem(backupKey)
		if (existing === raw) return
		localStorage.setItem(existing === null ? backupKey : `${backupKey}:${Date.now()}`, raw)
	} catch (error) {
		console.error(`Couldn't back up ${name}`, error)
	}
}

type StorageOptions = {
	/**
	 * The version of the saved shape this code reads (the store's `version`).
	 * A save from a newer version, written by an updated copy of the app in
	 * another tab, is left untouched: the store starts empty, never writes
	 * over it, and the player is asked to reload. A save from an older version
	 * is copied to `preMigrationBackupKey` before it's migrated.
	 */
	version?: number
}

/** Keys whose ISO string values are turned back into Dates on load. */
const DATE_KEYS = new Set(['createdAt', 'updatedAt', 'completedAt'])

/** Saves Maps as tagged entry lists (Dates already save as ISO strings). */
const replacer = (_key: string, value: unknown) =>
	value instanceof Map ? { __type: 'Map', value: Array.from(value.entries()) } : value

/** Turns tagged entry lists back into Maps, and date keys back into Dates. */
const reviver = (key: string, value: any) => {
	if (value && value.__type === 'Map') return new Map(value.value)
	if (DATE_KEYS.has(key) && typeof value === 'string') return new Date(value)
	return value
}

/** A save as the text it's stored as, for comparing two saves. */
const serialize = (value: unknown) => JSON.stringify(value, replacer)

const same = (a: unknown, b: unknown) => serialize(a) === serialize(b)

const time = (item: unknown) => {
	const updatedAt = (item as { updatedAt?: unknown } | undefined)?.updatedAt
	return updatedAt instanceof Date ? updatedAt.getTime() : -Infinity
}

/** Three-way merges one Map of saved things (games, players, groups) by id. */
const mergeMap = (
	base: Map<unknown, unknown>,
	ours: Map<unknown, unknown>,
	theirs: Map<unknown, unknown>,
) => {
	const merged = new Map<unknown, unknown>()
	for (const id of new Set([...ours.keys(), ...theirs.keys()])) {
		const b = base.get(id)
		const o = ours.get(id)
		const t = theirs.get(id)
		let pick: unknown
		if (same(o, t) || same(b, t)) {
			// Only this tab changed it (or neither did, or both did the same).
			pick = o
		} else if (same(b, o)) {
			// Only the other tab changed it, added it or deleted it.
			pick = t
		} else if (o === undefined || t === undefined) {
			// One tab deleted it while the other changed it: keep the changes.
			pick = o ?? t
		} else {
			// Both tabs changed it: the one changed last wins, this tab on a tie.
			pick = time(t) > time(o) ? t : o
		}
		if (pick !== undefined) merged.set(id, pick)
	}
	return merged
}

/**
 * Merges what this tab is saving (`ours`) with what another tab saved since
 * this tab last read or wrote (`theirs`), using that last copy (`base`) to
 * tell who changed what. Maps (saved games, players, groups) merge item by
 * item; any other field keeps this tab's value if this tab changed it.
 */
export const mergeSaves = <S>(base: S | undefined, ours: S, theirs: S): S => {
	const b = (base ?? {}) as Record<string, unknown>
	const o = ours as Record<string, unknown>
	const t = theirs as Record<string, unknown>
	const merged: Record<string, unknown> = {}
	for (const key of new Set([...Object.keys(t), ...Object.keys(o)])) {
		if (o[key] instanceof Map && t[key] instanceof Map) {
			const baseMap = b[key] instanceof Map ? (b[key] as Map<unknown, unknown>) : new Map()
			merged[key] = mergeMap(baseMap, o[key], t[key])
		} else {
			merged[key] = key in o && !same(b[key], o[key]) ? o[key] : key in t ? t[key] : o[key]
		}
	}
	return merged as S
}

/** Rehydrates the store saved under a key, for stores set up with `syncAcrossTabs`. */
const rehydrators = new Map<string, () => void>()

type PersistApi = {
	persist: { getOptions: () => { name?: string }; rehydrate: () => Promise<void> | void }
}

/**
 * Keeps a persisted store in step with other open tabs: whenever another tab
 * saves under the same key, this tab reloads it from storage. Saves merge too
 * (see `mapAndDateStorage`), so a tab that hasn't caught up yet can't write
 * over what another tab saved.
 */
export const syncAcrossTabs = (store: PersistApi) => {
	const name = store.persist.getOptions().name
	if (!name || typeof window === 'undefined') return
	const rehydrate = () => void store.persist.rehydrate()
	rehydrators.set(name, rehydrate)
	window.addEventListener('storage', (event) => {
		// A null key means storage was cleared.
		if (event.storageArea === localStorage && (event.key === name || event.key === null)) {
			rehydrate()
		}
	})
}

/**
 * localStorage for a persisted Zustand store whose state holds Maps and
 * `createdAt`/`updatedAt`/`completedAt` Dates. JSON has neither, so Maps are
 * saved as tagged entry lists and those dates as ISO strings, then turned back
 * on load.
 *
 * Several tabs can have the app open. Each save first checks whether another
 * tab saved since this one last read or wrote; if so, the two are merged game
 * by game (`mergeSaves`), so nothing the other tab saved is lost, and this tab
 * reloads the merged copy. When both tabs changed the same game, the one
 * changed last wins. Stores set up with `syncAcrossTabs` also reload as soon
 * as another tab saves, so that's rare.
 *
 * A save can fail, most often because storage is full. The change still shows
 * on screen, so the failure is reported to `useSaveStatus` instead, which
 * warns the player and lets them try again; the next good save clears it.
 *
 * If a save can't be parsed at all, the store starts empty, and its next save
 * would write over the damaged text. So that text is first copied to
 * `unreadableBackupKey(name)`, where it stays until someone removes it.
 *
 * Saves carry the version of their shape; see `StorageOptions.version` for
 * what happens when it isn't this code's.
 */
export const mapAndDateStorage = <S>({ version }: StorageOptions = {}): PersistStorage<S> => {
	/** Stores holding a newer version's save, which this code must never write over. */
	const newer = new Set<string>()
	/** The text this tab last read or wrote for each store (null: nothing was saved). */
	const lastSeen = new Map<string, string | null>()

	const parse = (raw: string) => JSON.parse(raw, reviver) as StorageValue<S>

	const flagNewer = (name: string, savedVersion: number) => {
		newer.add(name)
		reportNewerSave(name)
		console.error(
			`${name} was saved by a newer version of Scoreboard (v${savedVersion}, this is v${version}); leaving it untouched`,
		)
	}

	/** Folds in anything another tab saved since this tab last read or wrote. */
	const withOtherTabs = (name: string, value: StorageValue<S>, raw: string | null) => {
		if (raw === null || !lastSeen.has(name) || raw === lastSeen.get(name)) return value
		let theirs: StorageValue<S>
		let base: StorageValue<S> | undefined
		try {
			theirs = parse(raw)
			const seen = lastSeen.get(name)
			base = seen ? parse(seen) : undefined
		} catch {
			return value
		}
		// Saves of another shape (mid-migration) aren't merged.
		if (theirs.version !== value.version || (base && base.version !== value.version)) {
			return value
		}
		const state = mergeSaves(base?.state, value.state, theirs.state)
		if (!same(state, value.state)) {
			// Show what the other tab saved here too.
			queueMicrotask(() => rehydrators.get(name)?.())
		}
		return { ...value, state }
	}

	const setItem = (name: string, value: StorageValue<S>) => {
		if (newer.has(name)) return
		try {
			const raw = localStorage.getItem(name)
			let toSave = value
			if (raw !== null) {
				let saved: StorageValue<S> | undefined
				try {
					saved = parse(raw)
				} catch {
					// Unreadable; getItem already kept a copy.
				}
				const savedVersion = saved?.version
				if (
					version !== undefined &&
					typeof savedVersion === 'number' &&
					savedVersion > version
				) {
					// Another tab updated the app and saved in the new shape.
					flagNewer(name, savedVersion)
					return
				}
				toSave = withOtherTabs(name, value, raw)
			}
			const text = serialize(toSave)
			localStorage.setItem(name, text)
			lastSeen.set(name, text)
			reportSaved(name)
		} catch (error) {
			console.error(`Couldn't save ${name}`, error)
			reportSaveFailed(name, () => setItem(name, value), error)
		}
	}

	return {
		setItem,
		removeItem: (name: string) => {
			localStorage.removeItem(name)
			lastSeen.set(name, null)
		},
		getItem: (name: string) => {
			const raw = localStorage.getItem(name)
			if (raw === null) {
				lastSeen.set(name, null)
				return null
			}
			let value: StorageValue<S>
			try {
				value = parse(raw)
			} catch (error) {
				backUpRaw(name, unreadableBackupKey(name))
				console.error(
					`Saved data in ${name} can't be read; a copy is kept in ${unreadableBackupKey(name)}`,
					error,
				)
				return null
			}
			if (value && version !== undefined && typeof value.version === 'number') {
				if (value.version > version) {
					flagNewer(name, value.version)
					return null
				}
				if (value.version < version) {
					backUpRaw(name, preMigrationBackupKey(name, value.version))
				}
			}
			lastSeen.set(name, raw)
			return value
		},
	}
}
