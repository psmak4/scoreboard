import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameEntry } from '@/lib/games'
import {
	addGame,
	deleteGame,
	phase10Records,
	summarizeGame,
	usePhase10Store,
} from '@/stores/phase10-store'

const Phase10List = ({ game }: { game: GameEntry }) => {
	const games = usePhase10Store((state) => state.games)

	const { fastest, lowestWin } = phase10Records(games.values())
	const extraStats: ExtraStat[] = []
	if (fastest) {
		extraStats.push({
			label: 'Fastest finish',
			value: `${fastest.name} in ${fastest.value} hands`,
		})
	}
	if (lowestWin) {
		extraStats.push({
			label: 'Lowest winning score',
			value: `${lowestWin.name} with ${lowestWin.value}`,
		})
	}

	return (
		<GameLanding
			game={game}
			games={games}
			summarize={summarizeGame}
			lowWins
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default Phase10List
