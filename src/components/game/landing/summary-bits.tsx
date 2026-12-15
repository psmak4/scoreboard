import { ProgressBadge, WonBadge } from '@/components/game/saved-games-list'
import { isFinished, type GameSummary } from '@/lib/game-summary'
import { joinNames, playerColor } from '@/lib/player-colors'

/** Who won a saved game, or how far along it is. */
export const StatusBadge = ({ summary }: { summary: GameSummary }) => {
	if (!isFinished(summary)) return <ProgressBadge>{summary.progress}</ProgressBadge>
	const names = joinNames(
		summary.players.filter((p) => summary.winnerIds.includes(p.id)).map((p) => p.name),
	)
	return <WonBadge>{names} won</WonBadge>
}

/** A little stack of player color dots. */
export const ColorDots = ({ players }: { players: { id?: string; colorIndex: number }[] }) => (
	<span className="inline-flex shrink-0 -space-x-1" aria-hidden="true">
		{players.map((p, i) => (
			<span
				key={p.id ?? i}
				className="size-4 rounded-full border-2 border-ink"
				style={{ background: playerColor(p.colorIndex) }}
			/>
		))}
	</span>
)
