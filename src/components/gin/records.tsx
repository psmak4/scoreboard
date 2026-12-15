import type { ExtraStat } from '@/components/game/landing/stats-card'
import { computeGinStats } from '@/stores/gin-stats'
import type { RoundGame } from '@/stores/round-game-store'

/** Gin Rummy's own Hall of fame tiles: shutouts and the busiest head-to-head. */
export const ginRecords = (games: Iterable<RoundGame>): ExtraStat[] => {
	const { shutouts, rivalry } = computeGinStats(games)
	const records: ExtraStat[] = []
	if (shutouts > 0) {
		records.push({ label: 'Shutouts', value: shutouts })
	}
	if (rivalry) {
		const [leader, trailer] = rivalry.names
		const [a, b] = rivalry.wins
		records.push({
			label: 'Head to head',
			value:
				a === b ? `${leader} ${a}–${b} ${trailer}` : `${leader} leads ${trailer} ${a}–${b}`,
		})
	}
	return records
}
