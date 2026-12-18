import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import {
	addGame,
	computeRecords,
	deleteGame,
	summarizeGame,
	useRookStore,
	type RookGame,
} from '@/stores/rook-store'

const Note = ({ children }: { children: string }) => (
	<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">{children}</span>
)

/** The biggest bid made and the bids set: records only Rook has. */
const rookStats = (games: Map<string, RookGame>): ExtraStat[] => {
	const { bestBid, sets } = computeRecords(games.values())
	const stats: ExtraStat[] = []
	if (bestBid) {
		stats.push({
			label: 'Biggest bid made',
			value: (
				<>
					{bestBid.bid}
					<Note>{bestBid.team}</Note>
				</>
			),
		})
	}
	if (sets.count > 0) {
		stats.push({
			label: 'Bids set',
			value: (
				<>
					{sets.count}
					{sets.leader && <Note>{`most: ${sets.leader}`}</Note>}
				</>
			),
		})
	}
	return stats
}

const RookList = ({ game, view }: GameListProps) => {
	const games = useRookStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			extraStats={rookStats(games)}
		/>
	)
}

export default RookList
