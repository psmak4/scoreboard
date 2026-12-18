import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import { addGame, deleteGame, getRecords, summarizeGame, useQwixxStore } from '@/stores/qwixx-store'

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

const Dot = ({ colorIndex }: { colorIndex: number }) => (
	<span
		aria-hidden="true"
		className="mr-1.5 inline-block size-4 shrink-0 rounded-full border-2 border-ink align-[-1px]"
		style={{ background: playerColor(colorIndex) }}
	/>
)

const QwixxList = ({ game, view }: GameListProps) => {
	const games = useQwixxStore((state) => state.games)
	const { highScore, mostLocks } = getRecords(games.values())

	const extraStats: ExtraStat[] = []
	if (highScore) {
		extraStats.push({
			label: 'High score',
			value: (
				<>
					<Dot colorIndex={highScore.colorIndex} />
					{highScore.name} {highScore.score}
					<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
						{shortDate.format(highScore.createdAt)}
					</span>
				</>
			),
		})
	}
	if (mostLocks) {
		extraStats.push({
			label: 'Most rows locked',
			value: (
				<>
					<Dot colorIndex={mostLocks.colorIndex} />
					{mostLocks.name} ×{mostLocks.count}
				</>
			),
		})
	}

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default QwixxList
