import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import {
	addGame,
	computeRecords,
	deleteGame,
	summarizeGame,
	useSpadesStore,
	type SpadesGame,
} from '@/stores/spades-store'

const Note = ({ children }: { children: string }) => (
	<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">{children}</span>
)

/** Best single hand and nils made: records only Spades has. */
const spadesStats = (games: Map<string, SpadesGame>): ExtraStat[] => {
	const { bestHand, nilsMade, blindNilsMade } = computeRecords(games.values())
	if (!bestHand) return []

	return [
		{
			label: 'Best hand',
			value: (
				<>
					{bestHand.points > 0 ? '+' : ''}
					{bestHand.points}
					<Note>{bestHand.name}</Note>
				</>
			),
		},
		{
			label: 'Nils made',
			value: (
				<>
					{nilsMade}
					{blindNilsMade > 0 && <Note>{`${blindNilsMade} blind`}</Note>}
				</>
			),
		},
	]
}

const SpadesList = ({ game, view }: GameListProps) => {
	const games = useSpadesStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={spadesStats(games)}
		/>
	)
}

export default SpadesList
