import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import {
	addGame,
	computeRecords,
	deleteGame,
	summarizeGame,
	useCanastaStore,
	type CanastaGame,
} from '@/stores/canasta-store'

const Note = ({ children }: { children: string }) => (
	<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">{children}</span>
)

/** Best single hand, and canastas logged with the count-up helper. */
const canastaStats = (games: Map<string, CanastaGame>): ExtraStat[] => {
	const { bestHand, natural, mixed } = computeRecords(games.values())
	if (!bestHand) return []

	const stats: ExtraStat[] = [
		{
			label: 'Best hand',
			value: (
				<>
					{bestHand.points > 0 ? '+' : ''}
					{bestHand.points.toLocaleString('en-US')}
					<Note>{bestHand.name}</Note>
				</>
			),
		},
	]
	if (natural + mixed > 0) {
		stats.push({
			label: 'Canastas counted',
			value: (
				<>
					{natural + mixed}
					<Note>{`${natural} natural`}</Note>
				</>
			),
		})
	}
	return stats
}

const CanastaList = ({ game, view }: GameListProps) => {
	const games = useCanastaStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={canastaStats(games)}
		/>
	)
}

export default CanastaList
