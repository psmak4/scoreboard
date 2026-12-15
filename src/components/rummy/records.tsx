import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { RoundGame } from '@/stores/round-game-store'

/** Rummy's own Hall of fame tile: how often someone went rummy (a doubled hand), and who most. */
export const rummyRecords = (games: Iterable<RoundGame>): ExtraStat[] => {
	let rummies = 0
	const rummiesBy = new Map<string, { name: string; count: number }>()

	for (const game of games) {
		for (const round of game.rounds) {
			const winner = round.doubled && game.players.find((p) => p.id === round.winnerId)
			if (!winner) continue
			rummies += 1
			const key = winner.name.trim().toLowerCase()
			const row = rummiesBy.get(key) ?? { name: winner.name, count: 0 }
			row.count += 1
			rummiesBy.set(key, row)
		}
	}
	if (rummies === 0) return []

	// Most rummies first; on a tie, whoever got there first in the saved games.
	const top = [...rummiesBy.values()].reduce((a, b) => (b.count > a.count ? b : a))
	return [
		{
			label: 'Went rummy',
			value: (
				<>
					{rummies}×
					<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
						{rummies === 1 ? `by ${top.name}` : `most by ${top.name}`}
					</span>
				</>
			),
		},
	]
}
