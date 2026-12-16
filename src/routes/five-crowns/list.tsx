import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	summarizeGame,
	useFiveCrownsStore,
} from '@/stores/five-crowns-store'

const FiveCrownsList = ({ game, view }: GameListProps) => {
	const games = useFiveCrownsStore((state) => state.games)

	// A rematch deals the same rounds as the table's last game.
	const lastSetup = (playerIds: string[]) =>
		[...games.values()]
			.filter((g) => g.players.some((p) => playerIds.includes(p.id)))
			.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0]

	const { bestGame, wentOut, roundsPlayed } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (bestGame) {
		extraStats.push({
			label: 'Lowest win',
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
	if (roundsPlayed > 0) {
		extraStats.push({ label: 'Rounds played', value: roundsPlayed })
		extraStats.push({ label: 'Went out', value: wentOut })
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
				const last = lastSetup(table.map((p) => p.id))
				return addGame(
					table,
					last && { firstCards: last.firstCards, lastCards: last.lastCards },
				)
			}}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default FiveCrownsList
