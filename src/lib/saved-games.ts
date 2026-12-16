import type { BaseGame } from '@/lib/game-store'
import { byLastPlayed, type GameSummary } from '@/lib/game-summary'

/** A zustand game store, as far as reading its saved games from outside React goes. */
type GamesStore<G> = {
	getState: () => { games: Map<string, G> }
	subscribe: (listener: () => void) => () => void
}

/**
 * One game's saved games, summarized, for pages that look across every game
 * (the home page). Read it with `useAllSavedGames`.
 */
export type SavedGames = {
	subscribe: (listener: () => void) => () => void
	/** Every saved game as a summary, most recently played first. The same array until the games change. */
	getSummaries: () => GameSummary[]
}

const isValidDate = (value: unknown) => value instanceof Date && !Number.isNaN(value.getTime())

/**
 * Turns saved games into summaries, most recently played first. A damaged saved game is
 * left out rather than taking the whole page down; opening it shows the error
 * screen, with a way to download its data.
 */
export const summarizeAll = <G extends BaseGame>(
	games: Iterable<G>,
	summarize: (game: G) => GameSummary,
	name = 'saved',
) =>
	[...games]
		.flatMap((saved) => {
			try {
				const summary = summarize(saved)
				// Lists sort by these, so a game without real dates would break them all.
				if (!isValidDate(summary.createdAt) || !isValidDate(summary.updatedAt)) {
					throw new Error('Saved game has no valid date')
				}
				return [summary]
			} catch (error) {
				console.error(`Skipping a ${name} game that can't be read`, saved.id, error)
				return []
			}
		})
		.sort(byLastPlayed)

/** Wraps a game's store so its summaries are only worked out again when its games change. */
export const savedGames = <G extends BaseGame>(
	store: GamesStore<G>,
	summarize: (game: G) => GameSummary,
): SavedGames => {
	let games: Map<string, G> | undefined
	let summaries: GameSummary[] = []
	return {
		subscribe: (listener) => store.subscribe(listener),
		getSummaries: () => {
			const current = store.getState().games
			if (current !== games) {
				games = current
				summaries = summarizeAll(current.values(), summarize)
			}
			return summaries
		},
	}
}

/** A store that pulls several games' summaries together, for `useSyncExternalStore`. */
export const combineSavedGames = (sources: readonly SavedGames[]) => {
	let snapshot: GameSummary[][] = []
	return {
		subscribe: (listener: () => void) => {
			const unsubscribes = sources.map((source) => source.subscribe(listener))
			return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
		},
		/** Each source's summaries, in order. The same array until one of them changes. */
		getSnapshot: () => {
			const next = sources.map((source) => source.getSummaries())
			if (next.length !== snapshot.length || next.some((s, i) => s !== snapshot[i])) {
				snapshot = next
			}
			return snapshot
		},
	}
}
