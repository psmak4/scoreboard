import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mapAndDateStorage } from '@/lib/persist-storage'

/** App-wide preferences, kept on this device. */
export type SettingsState = {
	/** Keep the screen on while a game is open, so it doesn't lock between rounds. */
	keepScreenOn: boolean
}

export const useSettingsStore = create<SettingsState>()(
	persist((): SettingsState => ({ keepScreenOn: true }), {
		name: 'scoreboard-settings',
		version: 1,
		storage: mapAndDateStorage<SettingsState>(),
	}),
)

export const setKeepScreenOn = (keepScreenOn: boolean) =>
	useSettingsStore.setState({ keepScreenOn })
