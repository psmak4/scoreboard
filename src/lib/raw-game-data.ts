/**
 * The saved data behind a page that crashed, exactly as it sits in
 * localStorage, so it can be downloaded and nothing is lost. For one game's
 * page that is just that game's entry; otherwise (or if the save can't be
 * parsed) it is everything under the store's key.
 */
export type RawGameData = {
	fileName: string
	json: string
	/** True when it's just the one game's entry, not the whole save. */
	oneGame: boolean
}

export const rawGameData = (storageKey: string, gameId?: string): RawGameData | null => {
	let raw: string | null
	try {
		raw = localStorage.getItem(storageKey)
	} catch {
		return null
	}
	if (raw === null) return null

	if (gameId) {
		const entry = findEntry(raw, gameId)
		if (entry !== undefined) {
			return {
				fileName: `${storageKey}-${gameId.slice(0, 8)}.json`,
				json: JSON.stringify({ storageKey, id: gameId, game: entry }, null, 2),
				oneGame: true,
			}
		}
	}
	return { fileName: `${storageKey}.json`, json: raw, oneGame: false }
}

/** One game's saved entry, read without reviving it, or undefined if it can't be found. */
const findEntry = (raw: string, gameId: string): unknown => {
	try {
		const entries: unknown = JSON.parse(raw)?.state?.games?.value
		if (!Array.isArray(entries)) return undefined
		const match = entries.find((e) => Array.isArray(e) && e[0] === gameId)
		return match ? match[1] : undefined
	} catch {
		return undefined
	}
}

/** Saves `data` to the device as a .json file. Works offline: nothing leaves the browser. */
export const downloadRawGameData = ({ fileName, json }: RawGameData) => {
	const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
	const link = document.createElement('a')
	link.href = url
	link.download = fileName
	document.body.append(link)
	link.click()
	link.remove()
	setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Which saved data a page shows, from its path: "/nertz/abc" is Nertz game
 * "abc", "/nertz" is every Nertz game, and pages that aren't a game's have none.
 */
export const savedDataForPath = (
	pathname: string,
	games: readonly { path: string; storageKey: string }[],
): { storageKey: string; gameId?: string } | null => {
	const [, first, second] = pathname.split('/')
	const game = games.find((g) => g.path === `/${first}`)
	if (!game) return null
	return second
		? { storageKey: game.storageKey, gameId: decodeURIComponent(second) }
		: { storageKey: game.storageKey }
}
