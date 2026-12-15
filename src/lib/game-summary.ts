/**
 * A game-agnostic view of one saved game. Each game turns its own saved shape
 * into this, and the landing page (mini scoreboards, the Continue card, stats,
 * the leaderboard and Rematch) is built from it alone.
 */
export type SummaryPlayer = {
	id: string
	name: string
	colorIndex: number
	/** Their saved player id, when they were picked from Players. */
	profileId?: string
	/** Their current total. */
	score: number
	/**
	 * Their place, 1 for the lead, for games where the total alone doesn't
	 * decide it (Phase 10 ranks by phase first). Standings sort by it when set.
	 */
	rank?: number
	/** A short extra shown beside their total, like "Phase 7". */
	note?: string
}

export type GameSummary = {
	id: string
	createdAt: Date
	players: SummaryPlayer[]
	/** Who won; empty while the game is still going. Several ids mean a shared win. */
	winnerIds: string[]
	/** How far along it is, like "Round 3 played". */
	progress: string
}

export type SummaryOptions = {
	/** True for games where the lowest total wins (Golf, Phase 10). */
	lowWins?: boolean
}

/** How a saved game's start time is shown, like "Sat, Dec 13, 7:30 PM". */
export const gameDateFormat = new Intl.DateTimeFormat(undefined, {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
})

export const isFinished = (summary: GameSummary) => summary.winnerIds.length > 0

/** Players best-first: by rank when given, then highest total first, or lowest when low wins. */
export const sortStandings = (players: SummaryPlayer[], { lowWins = false }: SummaryOptions = {}) =>
	[...players].sort(
		(a, b) =>
			(a.rank ?? 0) - (b.rank ?? 0) || (lowWins ? a.score - b.score : b.score - a.score),
	)

const newestFirst = (summaries: GameSummary[]) =>
	[...summaries].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

/** The newest game nobody has won yet, to pick up where you left off. */
export const findGameInProgress = (summaries: GameSummary[]) =>
	newestFirst(summaries).find((s) => !isFinished(s))

/** The table from the newest game that had anyone at it, for a one-tap rematch. */
export const findLastTable = (summaries: GameSummary[]) =>
	newestFirst(summaries).find((s) => s.players.length > 0)?.players ?? []

export type LeaderboardRow = {
	/** Set when the row is a saved player, so the page can show their current name. */
	profileId?: string
	name: string
	colorIndex: number
	wins: number
	/** Finished games they played in. */
	played: number
}

export type GameStats = {
	/** Every saved game, finished or not. */
	saved: number
	finished: number
	/** Whoever won the newest finished game (several on a shared win). */
	champs: SummaryPlayer[]
	/** The widest winning margin over the runner-up in one game. */
	biggestWin: { winner: SummaryPlayer; margin: number; createdAt: Date } | null
	/** Most wins first, then the best win rate, then fewest games; top 5. */
	leaderboard: LeaderboardRow[]
}

/**
 * Who a player is across games: their saved player id when they have one,
 * else their name, ignoring case (guests and games from before saved players).
 */
export const playerKey = (player: Pick<SummaryPlayer, 'name' | 'profileId'>) =>
	player.profileId ? `profile:${player.profileId}` : `name:${player.name.trim().toLowerCase()}`

/**
 * Stats over a game's saved games. Each game seats its own players, so they
 * are matched across games by `playerKey`.
 */
export const computeStats = (
	summaries: GameSummary[],
	{ lowWins = false }: SummaryOptions = {},
): GameStats => {
	const finished = newestFirst(summaries).filter(isFinished)

	const champs = finished[0]
		? finished[0].players.filter((p) => finished[0].winnerIds.includes(p.id))
		: []

	let biggestWin: GameStats['biggestWin'] = null
	for (const game of finished) {
		if (game.winnerIds.length !== 1 || game.players.length < 2) continue
		const [winner, runnerUp] = sortStandings(game.players, { lowWins })
		if (winner.id !== game.winnerIds[0]) continue
		// The winner's lead on points; ranked games can be won on fewer (or more) points.
		const margin = lowWins ? runnerUp.score - winner.score : winner.score - runnerUp.score
		if (margin <= 0) continue
		if (!biggestWin || margin > biggestWin.margin) {
			biggestWin = { winner, margin, createdAt: game.createdAt }
		}
	}

	// Newest games come first, so each row keeps the name and color they used last.
	const rows = new Map<string, LeaderboardRow>()
	for (const game of finished) {
		for (const player of game.players) {
			const key = playerKey(player)
			const row = rows.get(key) ?? {
				...(player.profileId ? { profileId: player.profileId } : {}),
				name: player.name,
				colorIndex: player.colorIndex,
				wins: 0,
				played: 0,
			}
			row.played += 1
			if (game.winnerIds.includes(player.id)) row.wins += 1
			rows.set(key, row)
		}
	}
	const leaderboard = [...rows.values()]
		.filter((row) => row.wins > 0)
		.sort(
			(a, b) =>
				b.wins - a.wins ||
				b.wins / b.played - a.wins / a.played ||
				a.played - b.played ||
				a.name.localeCompare(b.name),
		)
		.slice(0, 5)

	return { saved: summaries.length, finished: finished.length, champs, biggestWin, leaderboard }
}
