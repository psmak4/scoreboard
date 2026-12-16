import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mapAndDateStorage, syncAcrossTabs } from '@/lib/persist-storage'

/** App-wide preferences, kept on this device. */
export type SettingsState = {
	/** Keep the screen on while a game is open, so it doesn't lock between rounds. */
	keepScreenOn: boolean
}

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const SETTINGS_VERSION = 1

export const useSettingsStore = create<SettingsState>()(
	persist((): SettingsState => ({ keepScreenOn: true }), {
		name: 'scoreboard-settings',
		version: SETTINGS_VERSION,
		storage: mapAndDateStorage<SettingsState>({ version: SETTINGS_VERSION }),
	}),
)

// Another tab's saves show up here as they happen.
syncAcrossTabs(useSettingsStore)

export const setKeepScreenOn = (keepScreenOn: boolean) =>
	useSettingsStore.setState({ keepScreenOn })
