import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	summarizeGame,
	useMexicanTrainStore,
	type MexicanTrainSetup,
} from '@/stores/mexican-train-store'

const Holder = ({ name, colorIndex, text }: { name: string; colorIndex: number; text: string }) => (
	<span className="inline-flex items-center gap-1.5">
		<span
			aria-hidden="true"
			className="size-4 shrink-0 rounded-full border-2 border-ink"
			style={{ background: playerColor(colorIndex) }}
		/>
		{name}, {text}
	</span>
)

const MexicanTrainList = ({ game, view }: GameListProps) => {
	const games = useMexicanTrainStore((state) => state.games)

	// A rematch plays the same way: the set, rounds and double-blank rule of the table's last game.
	const lastSetup = (playerIds: string[]): MexicanTrainSetup | undefined => {
		const last = [...games.values()]
			.filter((g) => g.players.some((p) => playerIds.includes(p.id)))
			.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
		return (
			last && {
				highestDouble: last.highestDouble,
				roundCount: last.roundCount,
				doubleBlank: last.doubleBlank,
			}
		)
	}

	const { mostOut, biggestHand, roundsPlayed } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (mostOut) {
		extraStats.push({
			label: 'Out the most',
			value: (
				<Holder
					{...mostOut}
					text={`${mostOut.count} ${mostOut.count === 1 ? 'time' : 'times'}`}
				/>
			),
		})
	}
	if (biggestHand) {
		extraStats.push({
			label: 'Biggest hand',
			value: <Holder {...biggestHand} text={`${biggestHand.score} pips`} />,
		})
	}
	if (roundsPlayed > 0) extraStats.push({ label: 'Rounds played', value: roundsPlayed })

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			lowWins
			onNewGame={(table) =>
				table ? addGame(table, lastSetup(table.map((p) => p.id))) : addGame()
			}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default MexicanTrainList
