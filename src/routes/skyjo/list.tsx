import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	setupOf,
	summarizeGame,
	useSkyjoStore,
} from '@/stores/skyjo-store'
import { lastGameWith } from '@/lib/game-summary'

const Holder = ({
	name,
	colorIndex,
	value,
}: {
	name: string
	colorIndex: number
	value: number
}) => (
	<span className="inline-flex items-center gap-1.5">
		<span
			aria-hidden="true"
			className="size-4 shrink-0 rounded-full border-2 border-ink"
			style={{ background: playerColor(colorIndex) }}
		/>
		{name}, {value}
	</span>
)

const SkyjoList = ({ game, view }: GameListProps) => {
	const games = useSkyjoStore((state) => state.games)

	const { bestRound, topEnder, doubled, roundsPlayed } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (bestRound) {
		extraStats.push({
			label: 'Best round',
			value: <Holder {...bestRound} value={bestRound.score} />,
		})
	}
	if (topEnder) {
		extraStats.push({
			label: 'Ended the most',
			value: <Holder {...topEnder} value={topEnder.count} />,
		})
	}
	if (roundsPlayed > 0) {
		extraStats.push({ label: 'Rounds played', value: roundsPlayed })
		if (doubled > 0) extraStats.push({ label: 'Doubled', value: doubled })
	}

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			lowWins
			onNewGame={(table) => {
				if (!table) return addGame()
				// A rematch keeps the table's house rules: the target and doubling.
				const last = lastGameWith(
					games.values(),
					table.map((p) => p.id),
				)
				return addGame(table, last && setupOf(last))
			}}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default SkyjoList
