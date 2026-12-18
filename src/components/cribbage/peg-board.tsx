import { playerColor } from '@/lib/player-colors'
import {
	DOUBLE_SKUNK_LINE,
	SKUNK_LINE,
	WINNING_SCORE,
	type CribbagePlayer,
	type CribbageScore,
} from '@/stores/cribbage-store'

type Params = {
	players: CribbagePlayer[]
	scores: Map<string, CribbageScore>
}

const at = (points: number) => `${(points / WINNING_SCORE) * 100}%`

/** Lines across the board, labelled once above the lanes. */
const MARKS = [
	{ points: DOUBLE_SKUNK_LINE, label: '61' },
	{ points: SKUNK_LINE, label: '91 skunk' },
]

/**
 * A straightened-out cribbage board: one lane per player from 0 to 121, with the
 * front peg at their score and the back peg where they were before their last move.
 */
const PegBoard = ({ players, scores }: Params) => (
	<div className="pop rounded-2xl bg-tangerine px-4 py-3">
		<div className="relative mr-3 ml-3 h-5 text-[11px] font-black">
			{MARKS.map((mark) => (
				<span
					key={mark.points}
					className="absolute -translate-x-1/2 whitespace-nowrap"
					style={{ left: at(mark.points) }}
				>
					{mark.label}
				</span>
			))}
			<span className="absolute right-0 translate-x-1/2">121</span>
		</div>
		<ul className="space-y-2" aria-label="Peg board">
			{players.map((player) => {
				const score = scores.get(player.id) ?? { total: 0, previous: 0 }
				return (
					<li
						key={player.id}
						aria-label={`${player.name}: front peg ${score.total}, back peg ${score.previous}`}
						className="relative h-7 rounded-full border-2 border-ink bg-background px-3"
					>
						<div className="relative h-full">
							{/* A hole every five points, like the groups on a real board. */}
							<div
								aria-hidden="true"
								className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2"
								style={{
									backgroundImage:
										'radial-gradient(circle, var(--ink) 1.5px, transparent 2px)',
									backgroundSize: `${(5 / WINNING_SCORE) * 100}% 100%`,
									opacity: 0.35,
								}}
							/>
							{MARKS.map((mark) => (
								<span
									key={mark.points}
									aria-hidden="true"
									className="absolute inset-y-0 w-0.5 bg-foreground/40"
									style={{ left: at(mark.points) }}
								/>
							))}
							<span
								aria-hidden="true"
								className="absolute inset-y-0 right-0 w-1 rounded bg-foreground"
							/>
							<span
								aria-hidden="true"
								className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-card transition-[left] duration-500"
								style={{ left: at(score.previous) }}
							/>
							<span
								aria-hidden="true"
								className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-ink transition-[left] duration-500"
								style={{
									left: at(score.total),
									background: playerColor(player.colorIndex),
								}}
							/>
						</div>
					</li>
				)
			})}
		</ul>
	</div>
)

export default PegBoard
