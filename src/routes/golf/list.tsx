import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import { addGame, deleteGame, getRecords, summarizeGame, useGolfStore } from '@/stores/golf-store'

const GolfList = ({ game, view }: GameListProps) => {
	const games = useGolfStore((state) => state.games)

	// A rematch plays the same course: as many holes as the table's last game.
	const lastHoleCount = (playerIds: string[]) =>
		[...games.values()]
			.filter((g) => g.players.some((p) => playerIds.includes(p.id)))
			.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]?.holeCount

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
			onNewGame={(table) =>
				table ? addGame(table, lastHoleCount(table.map((p) => p.id))) : addGame()
			}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default GolfList
