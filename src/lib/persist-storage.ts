import { createJSONStorage } from 'zustand/middleware'

/**
 * localStorage for a persisted Zustand store whose state holds Maps and a
 * `createdAt` Date. JSON has neither, so Maps are saved as tagged entry lists
 * and `createdAt` as an ISO string, then turned back on load.
 */
export const mapAndDateStorage = <S>() =>
	createJSONStorage<S>(() => localStorage, {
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
	})
