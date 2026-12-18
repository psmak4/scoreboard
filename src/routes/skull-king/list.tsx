import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { lastGameWith, newestFirst } from '@/lib/game-summary'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	setupOf,
	summarizeGame,
	useSkullKingStore,
} from '@/stores/skull-king-store'

const SkullKingList = ({ game, view }: GameListProps) => {
	const games = useSkullKingStore((state) => state.games)

	const { bestGame, bidsMade, bidsTotal, skullKingsSunk } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (bestGame) {
		extraStats.push({
			label: 'Highest win',
			value: (
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-4 shrink-0 rounded-full border-2 border-ink"
						style={{ background: playerColor(bestGame.colorIndex) }}
					/>
					{bestGame.name}, {bestGame.score}
				</span>
			),
		})
	}
	if (bidsTotal > 0) {
		extraStats.push({
			label: 'Bids made',
			value: `${bidsMade} of ${bidsTotal} (${Math.round((bidsMade / bidsTotal) * 100)}%)`,
		})
		extraStats.push({ label: 'Skull Kings sunk', value: skullKingsSunk })
	}

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={(table) => {
				// A rematch keeps the table's rules; a new game keeps the last game's.
				const last = table
					? lastGameWith(
							games.values(),
							table.map((p) => p.id),
						)
					: newestFirst(games.values())[0]
				return addGame(table, last && setupOf(last))
			}}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default SkullKingList
