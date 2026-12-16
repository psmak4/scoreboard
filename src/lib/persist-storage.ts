import { createJSONStorage, type StorageValue } from 'zustand/middleware'
import { reportSaved, reportSaveFailed } from '@/lib/save-status'

/** Where an unreadable save is copied before the app starts over, like `scoreboard-nertz-games:unreadable`. */
export const unreadableBackupKey = (name: string) => `${name}:unreadable`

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
 */
export const mapAndDateStorage = <S>() => {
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

	const setItem = (name: string, value: StorageValue<S>) => {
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
			try {
				return storage.getItem(name)
			} catch (error) {
				const raw = localStorage.getItem(name)
				const backupKey = unreadableBackupKey(name)
				try {
					if (raw !== null && localStorage.getItem(backupKey) === null) {
						localStorage.setItem(backupKey, raw)
					}
				} catch (backupError) {
					console.error(`Couldn't back up ${name}`, backupError)
				}
				console.error(
					`Saved data in ${name} can't be read; a copy is kept in ${backupKey}`,
					error,
				)
				return null
			}
		},
	}
}
