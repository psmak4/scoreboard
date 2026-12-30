import KeepScoreGuide from '@/components/euchre/keep-score-guide'
import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import {
	addGame,
	computeRecords,
	deleteGame,
	summarizeGame,
	useEuchreStore,
	type EuchreGame,
} from '@/stores/euchre-store'

const Note = ({ children }: { children: string }) => (
	<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">{children}</span>
)

/** Loners marched and euchres dealt: records only Euchre has. */
const euchreStats = (games: Map<string, EuchreGame>): ExtraStat[] => {
	const { loners, euchres } = computeRecords(games.values())
	if (loners.count === 0 && euchres.count === 0) return []

	return [
		{
			label: 'Loners marched',
			value: (
				<>
					{loners.count}
					{loners.leader && <Note>{`most: ${loners.leader}`}</Note>}
				</>
			),
		},
		{
			label: 'Euchres',
			value: (
				<>
					{euchres.count}
					{euchres.leader && <Note>{`most: ${euchres.leader}`}</Note>}
				</>
			),
		},
	]
}

const EuchreList = ({ game, view }: GameListProps) => {
	const games = useEuchreStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={euchreStats(games)}
		>
			<KeepScoreGuide />
		</GameLanding>
	)
}

export default EuchreList
