import { create } from 'zustand'

type SaveStatus = {
	/**
	 * Saves that didn't make it to storage, by storage key, each with a way to
	 * try writing it again. Empty when everything is saved.
	 */
	failed: Map<string, () => void>
	/** The latest failure, so the warning can say why. */
	error: unknown
	/**
	 * Storage keys holding saves from a newer version of the app (updated in
	 * another tab). This copy leaves them alone and asks the player to reload.
	 */
	newer: Set<string>
}

/**
 * Whether everything the app meant to keep actually got written to storage.
 * Not persisted: it's about this visit only.
 */
export const useSaveStatus = create<SaveStatus>()(() => ({
	failed: new Map(),
	error: null,
	newer: new Set(),
}))

export const reportSaveFailed = (key: string, retry: () => void, error: unknown) => {
	const failed = new Map(useSaveStatus.getState().failed)
	failed.set(key, retry)
	useSaveStatus.setState({ failed, error })
}

export const reportNewerSave = (key: string) => {
	const { newer } = useSaveStatus.getState()
	if (newer.has(key)) return
	useSaveStatus.setState({ newer: new Set(newer).add(key) })
}

export const reportSaved = (key: string) => {
	const { failed } = useSaveStatus.getState()
	if (!failed.has(key)) return
	const next = new Map(failed)
	next.delete(key)
	useSaveStatus.setState({ failed: next })
}

/** Writes every save that failed again; any that still fail stay on the list. */
export const retryFailedSaves = () => {
	for (const retry of useSaveStatus.getState().failed.values()) retry()
}

/** Hides the warning until the next save fails. The failed saves are dropped from the retry list. */
export const dismissSaveWarning = () => useSaveStatus.setState({ failed: new Map(), error: null })

/** True when the browser said no because storage is full. */
export const isQuotaError = (error: unknown) =>
	error instanceof DOMException &&
	(error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
