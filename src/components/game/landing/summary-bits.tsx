import { ProgressBadge, WonBadge } from '@/components/game/saved-games-list'
import { isFinished, type GameSummary } from '@/lib/game-summary'
import { joinNames, playerColor } from '@/lib/player-colors'

/** Who won a saved game, or how far along it is, after what was played when the players named it. */
export const StatusBadge = ({ summary }: { summary: GameSummary }) => {
	const badge = isFinished(summary) ? (
		<WonBadge>
			{joinNames(
				summary.players.filter((p) => summary.winnerIds.includes(p.id)).map((p) => p.name),
			)}{' '}
			won
		</WonBadge>
	) : (
		<ProgressBadge>{summary.progress}</ProgressBadge>
	)
	if (!summary.title) return badge
	return (
		<span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
			<span className="font-black">{summary.title}</span>
			{badge}
		</span>
	)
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
