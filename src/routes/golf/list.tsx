import GameLanding, { type NewGameSeat } from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	rulesOf,
	summarizeGame,
	useGolfStore,
} from '@/stores/golf-store'
import { lastGameWith } from '@/lib/game-summary'

const GolfList = ({ game, view }: GameListProps) => {
	const games = useGolfStore((state) => state.games)

	// A rematch plays the same course: the holes and rules of the table's last game.
	const rematch = (table: NewGameSeat[]) => {
		const last = lastGameWith(
			games.values(),
			table.map((p) => p.id),
		)
		return last ? addGame(table, last.holeCount, rulesOf(last)) : addGame(table)
	}

	const { bestHole, holesPlayed } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (bestHole) {
		extraStats.push({
			label: 'Best hole',
			value: (
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-4 shrink-0 rounded-full border-2 border-ink"
						style={{ background: playerColor(bestHole.colorIndex) }}
					/>
					{bestHole.name}, {bestHole.score}
				</span>
			),
		})
	}
	if (holesPlayed > 0) extraStats.push({ label: 'Holes played', value: holesPlayed })

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			lowWins
			onNewGame={(table) => (table ? rematch(table) : addGame())}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default GolfList
