import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { RoundGameConfig } from '@/lib/round-games'
import { scorePlayers, type RoundGame } from '@/stores/round-game-store'

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

/**
 * Hall of fame records every round game can show: the biggest single hand
 * anyone won, and how many hands have been played across all saved games.
 */
export const roundGameRecords = (
	config: RoundGameConfig,
	games: Iterable<RoundGame>,
): ExtraStat[] => {
	const word = config.handWord
	let handsPlayed = 0
	let best: { name: string; points: number; createdAt: Date } | null = null

	for (const game of games) {
		handsPlayed += game.rounds.length
		// A game that counts hands won has no hand scores to compare.
		if (game.mode === 'hands') continue
		for (const player of scorePlayers(config, game)) {
			for (const [i, points] of player.scores.entries()) {
				if (points === null || points <= 0 || game.rounds[i]?.winnerId !== player.id)
					continue
				if (!best || points > best.points) {
					best = { name: player.name, points, createdAt: game.createdAt }
				}
			}
		}
	}

	const records: ExtraStat[] = []
	if (best) {
		const top = best
		records.push({
			label: `Biggest ${word}`,
			value: (
				<>
					{top.name} +{top.points}
					<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
						{shortDate.format(top.createdAt)}
					</span>
				</>
			),
		})
	}
	if (handsPlayed > 0) {
		records.push({
			label: `${word.charAt(0).toUpperCase()}${word.slice(1)}s played`,
			value: handsPlayed,
		})
	}
	return records
}
