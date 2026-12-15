import { isFinished, playerKey, type GameSummary } from '@/lib/game-summary'

/** How many saved games a landing page shows before "See all". */
export const RECENT_GAMES_LIMIT = 4

/** How many rows the history page shows at first, and adds each time you reach the end. */
export const HISTORY_PAGE_SIZE = 20

export type StatusFilter = 'all' | 'playing' | 'finished'

export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
	{ value: 'all', label: 'All' },
	{ value: 'playing', label: 'In progress' },
	{ value: 'finished', label: 'Finished' },
]

export const parseStatusFilter = (value: string | null): StatusFilter =>
	value === 'playing' || value === 'finished' ? value : 'all'

/**
 * The landing page's "Saved games": the newest few, leaving out the game the
 * Continue card already shows. `total` is everything else that's saved, for
 * the "See all" link.
 */
export const recentSavedGames = (
	newestFirst: GameSummary[],
	continueId: string | undefined,
	limit = RECENT_GAMES_LIMIT,
) => {
	const rest = newestFirst.filter((s) => s.id !== continueId)
	return { recent: rest.slice(0, limit), total: rest.length }
}

export type HistoryPlayer = {
	/** `playerKey`: the saved player's id when there is one, else the name. */
	key: string
	name: string
	colorIndex: number
	profileId?: string
	/** Games they're in. */
	games: number
}

/**
 * Everyone who has played, for the player filter: matched across games like
 * the leaderboard, with the name and color from their newest game, most
 * games first and then by name.
 */
export const historyPlayers = (newestFirst: GameSummary[]): HistoryPlayer[] => {
	const players = new Map<string, HistoryPlayer>()
	for (const game of newestFirst) {
		const seen = new Set<string>()
		for (const player of game.players) {
			const key = playerKey(player)
			if (seen.has(key)) continue
			seen.add(key)
			const row = players.get(key) ?? {
				key,
				name: player.name,
				colorIndex: player.colorIndex,
				...(player.profileId ? { profileId: player.profileId } : {}),
				games: 0,
			}
			row.games += 1
			players.set(key, row)
		}
	}
	return [...players.values()].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name))
}

/** The games that match the history page's filters, in the order given. */
export const filterHistory = (
	summaries: GameSummary[],
	{ status = 'all', player }: { status?: StatusFilter; player?: string | null },
) =>
	summaries.filter((s) => {
		if (status === 'playing' && isFinished(s)) return false
		if (status === 'finished' && !isFinished(s)) return false
		if (player && !s.players.some((p) => playerKey(p) === player)) return false
		return true
	})
