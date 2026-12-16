import { createJSONStorage, type StorageValue } from 'zustand/middleware'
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

/**
 * localStorage for a persisted Zustand store whose state holds Maps and
 * `createdAt`/`updatedAt`/`completedAt` Dates. JSON has neither, so Maps are
 * saved as tagged entry lists and those dates as ISO strings, then turned back
 * on load.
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
export const mapAndDateStorage = <S>({ version }: StorageOptions = {}) => {
	const storage = createJSONStorage<S>(() => localStorage, {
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
			if (DATE_KEYS.has(key) && typeof value === 'string') {
				return new Date(value)
			}
			return value
		},
	})!

	/** Stores holding a newer version's save, which this code must never write over. */
	const newer = new Set<string>()

	const setItem = (name: string, value: StorageValue<S>) => {
		if (newer.has(name)) return
		try {
			storage.setItem(name, value)
			reportSaved(name)
		} catch (error) {
			console.error(`Couldn't save ${name}`, error)
			reportSaveFailed(name, () => setItem(name, value), error)
		}
	}

	return {
		...storage,
		setItem,
		getItem: (name: string) => {
			let value: StorageValue<S> | null
			try {
				value = storage.getItem(name) as StorageValue<S> | null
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
					newer.add(name)
					reportNewerSave(name)
					console.error(
						`${name} was saved by a newer version of Scoreboard (v${value.version}, this is v${version}); leaving it untouched`,
					)
					return null
				}
				if (value.version < version) {
					backUpRaw(name, preMigrationBackupKey(name, value.version))
				}
			}
			return value
		},
	}
}
