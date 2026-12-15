let asked = false

/**
 * Asks the browser to keep Scoreboard's saved data even when the device runs
 * low on space, so games and players aren't cleared to make room. Browsers
 * decide on their own (Chrome grants it to sites you use a lot or installed,
 * Safari and Firefox may ask), so this is a best-effort request, made once per
 * visit and only after something has been saved.
 */
export const requestPersistentStorage = async () => {
	if (asked) return
	asked = true
	try {
		const storage = globalThis.navigator?.storage
		if (!storage?.persist || !storage.persisted) return
		if (await storage.persisted()) return
		await storage.persist()
	} catch {
		// Not supported or refused: the data is still saved, just not protected.
	}
}
