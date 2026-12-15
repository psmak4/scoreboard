import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { RoundGameConfig } from '@/lib/round-games'
import { scorePlayers, type RoundGame } from '@/stores/round-game-store'

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

/**
 * Hall of fame records every round game can show: the biggest single hand
 * anyone won, and how many hands have been played across all saved games.
 * Rummy also counts how often someone went rummy (a doubled hand).
 */
export const roundGameRecords = (
	config: RoundGameConfig,
	games: Iterable<RoundGame>,
): ExtraStat[] => {
	const word = config.handWord
	let handsPlayed = 0
	let best: { name: string; points: number; createdAt: Date } | null = null
	let rummies = 0
	const rummiesBy = new Map<string, { name: string; count: number }>()

	for (const game of games) {
		handsPlayed += game.rounds.length
		for (const round of game.rounds) {
			const winner = round.doubled && game.players.find((p) => p.id === round.winnerId)
			if (!winner) continue
			rummies += 1
			const key = winner.name.trim().toLowerCase()
			const row = rummiesBy.get(key) ?? { name: winner.name, count: 0 }
			row.count += 1
			rummiesBy.set(key, row)
		}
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
	if (config.canDouble && rummies > 0) {
		// Most rummies first; on a tie, whoever got there first in the saved games.
		const top = [...rummiesBy.values()].reduce((a, b) => (b.count > a.count ? b : a))
		records.push({
			label: 'Went rummy',
			value: (
				<>
					{rummies}×
					<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
						{rummies === 1 ? `by ${top.name}` : `most by ${top.name}`}
					</span>
				</>
			),
		})
	}
	return records
}
