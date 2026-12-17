import GameLanding, { type NewGameSeat } from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { lastGameWith } from '@/lib/game-summary'
import {
	addGame,
	deleteGame,
	getRecords,
	lastSetup,
	summarizeGame,
	useScorePadStore,
} from '@/stores/score-pad-store'

const ScorePadList = ({ game, view }: GameListProps) => {
	const games = useScorePadStore((state) => state.games)

	// A rematch plays the same thing again: the name and rules of the table's last game.
	// A new game starts blank, since it's probably something else.
	const rematch = (table: NewGameSeat[]) => {
		const last = lastGameWith(
			games.values(),
			table.map((p) => p.id),
		)
		return addGame(table, last ? lastSetup([last]) : undefined)
	}

	const { favorite, titles, rounds } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (favorite && favorite.count > 1) {
		extraStats.push({ label: 'Played most', value: `${favorite.title} ×${favorite.count}` })
	}
	if (titles > 0) extraStats.push({ label: 'Games named', value: titles })
	if (rounds > 0) extraStats.push({ label: 'Rounds scored', value: rounds })

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={(table) => (table ? rematch(table) : addGame())}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default ScorePadList
