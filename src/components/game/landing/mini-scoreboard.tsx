import { TrophyIcon } from '@/components/game/icons'
import { summaryStandings, type GameSummary } from '@/lib/game-summary'
import { playerColor } from '@/lib/player-colors'

type Props = {
	summary: GameSummary
	lowWins?: boolean
	/** Show at most this many players; the rest become "+2 more". */
	limit?: number
}

/** A saved game's standings in a few rows: color dot, name, total, best first. */
const MiniScoreboard = ({ summary, lowWins = false, limit = 4 }: Props) => {
	if (summary.players.length === 0) {
		return <p className="text-sm font-bold text-muted-foreground">No players yet</p>
	}

	const standings = summaryStandings(summary, { lowWins })
	const shown = standings.slice(0, limit)
	const hidden = standings.length - shown.length
	const hasScores =
		standings.some((p) => p.score !== 0 || (p.rank ?? 1) > 1) || summary.winnerIds.length > 0
	const leader = standings[0]

	return (
		<ol className="space-y-1" aria-label="Standings">
			{shown.map((player) => {
				const isWinner = summary.winnerIds.includes(player.id)
				const isLeading =
					hasScores &&
					(player.rank ?? 0) === (leader.rank ?? 0) &&
					player.score === leader.score

				return (
					<li
						key={player.id}
						className={`flex items-center gap-2 rounded-lg border-2 px-2 py-0.5 text-sm font-extrabold ${
							isLeading ? 'border-ink bg-background' : 'border-transparent'
						}`}
					>
						<span
							aria-hidden="true"
							className="size-3.5 shrink-0 rounded-full border-2 border-ink"
							style={{ background: playerColor(player.colorIndex) }}
						/>
						<span className="min-w-0 flex-1 truncate">{player.name}</span>
						{isWinner && (
							<>
								<TrophyIcon className="size-4" />
								<span className="sr-only">(winner)</span>
							</>
						)}
						{player.note && (
							<span className="shrink-0 text-xs text-muted-foreground">
								{player.note}
							</span>
						)}
						<span className="font-heading text-lg leading-none font-normal tabular-nums">
							{player.score.toLocaleString('en-US')}
						</span>
					</li>
				)
			})}
			{hidden > 0 && (
				<li className="px-2 text-xs font-extrabold text-muted-foreground">
					+{hidden} more
				</li>
			)}
		</ol>
	)
}

export default MiniScoreboard
