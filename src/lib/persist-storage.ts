import { createJSONStorage } from 'zustand/middleware'

/** Where an unreadable save is copied before the app starts over, like `scoreboard-nertz-games:unreadable`. */
export const unreadableBackupKey = (name: string) => `${name}:unreadable`

/**
 * localStorage for a persisted Zustand store whose state holds Maps and a
 * `createdAt` Date. JSON has neither, so Maps are saved as tagged entry lists
 * and `createdAt` as an ISO string, then turned back on load.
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
			if (key === 'createdAt' && typeof value === 'string') {
				return new Date(value)
			}
			return value
		},
	})!

	return {
		...storage,
		getItem: (name: string) => {
			try {
				return storage.getItem(name)
			} catch (error) {
				const raw = localStorage.getItem(name)
				const backupKey = unreadableBackupKey(name)
				if (raw !== null && localStorage.getItem(backupKey) === null) {
					localStorage.setItem(backupKey, raw)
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
