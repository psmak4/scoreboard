import type { GameSummary } from '@/lib/game-summary'
import type { Profile } from '@/stores/roster-store'

/** A saved player's current name and color, for a row that has their id. */
export const withCurrentName = <T extends { name: string; colorIndex: number; profileId?: string }>(
	row: T,
	roster: Map<string, Profile>,
): T => {
	const profile = row.profileId ? roster.get(row.profileId) : undefined
	return profile ? { ...row, name: profile.name, colorIndex: profile.colorIndex } : row
}

/** A saved game with its saved players under their current names. */
export const withCurrentNames = (summary: GameSummary, roster: Map<string, Profile>) =>
	summary.players.some((p) => p.profileId && roster.has(p.profileId))
		? { ...summary, players: summary.players.map((p) => withCurrentName(p, roster)) }
		: summary
