import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import {
	addGame,
	deleteGame,
	findSkunkings,
	isGameOver,
	summarizeGame,
	useCribbageStore,
	type CribbageGame,
} from '@/stores/cribbage-store'

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

/** Skunk records for the Hall of fame, once any game has been won. */
const skunkStats = (games: Map<string, CribbageGame>): ExtraStat[] => {
	if (![...games.values()].some(isGameOver)) return []

	const skunks = findSkunkings(games.values())
	const doubles = skunks.filter((s) => s.level === 'double').length
	const last = skunks[0]

	return [
		{
			label: 'Skunks',
			value: (
				<>
					{skunks.length}
					{doubles > 0 && (
						<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
							incl. {doubles} double
						</span>
					)}
				</>
			),
		},
		{
			label: 'Last skunk',
			value: last ? (
				<>
					{last.loser.name} at {last.total}
					<span className="block font-sans text-sm font-extrabold text-muted-foreground">
						{last.level === 'double' ? 'Double skunked' : 'Skunked'} by{' '}
						{last.winner.name} · {shortDate.format(last.createdAt)}
					</span>
				</>
			) : (
				'Nobody yet'
			),
		},
	]
}

const CribbageList = ({ game, view }: GameListProps) => {
	const games = useCribbageStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={skunkStats(games)}
		/>
	)
}

export default CribbageList
