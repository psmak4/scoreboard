import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	summarizeGame,
	useFarkleStore,
} from '@/stores/farkle-store'

const FarkleList = ({ game, view }: GameListProps) => {
	const games = useFarkleStore((state) => state.games)

	const { bestTurn, farkles } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (bestTurn) {
		extraStats.push({
			label: 'Best turn',
			value: (
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-4 shrink-0 rounded-full border-2 border-ink"
						style={{ background: playerColor(bestTurn.colorIndex) }}
					/>
					{bestTurn.name}, {bestTurn.points.toLocaleString('en-US')}
				</span>
			),
		})
	}
	if (farkles > 0) extraStats.push({ label: 'Farkles rolled', value: farkles })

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

export default FarkleList
