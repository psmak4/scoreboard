import GameLanding from '@/components/game/landing/game-landing'
import type { ExtraStat } from '@/components/game/landing/stats-card'
import type { GameListProps } from '@/lib/games'
import { playerColor } from '@/lib/player-colors'
import {
	addGame,
	deleteGame,
	getRecords,
	summarizeGame,
	useHeartsStore,
	type HeartsSetup,
} from '@/stores/hearts-store'

const HeartsList = ({ game, view }: GameListProps) => {
	const games = useHeartsStore((state) => state.games)

	// A rematch keeps the table's house rules: the target, the moon rule and the jack.
	const lastSetup = (playerIds: string[]): HeartsSetup | undefined =>
		[...games.values()]
			.filter((g) => g.players.some((p) => playerIds.includes(p.id)))
			.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0]

	const { moonShooter, moonShots, handsPlayed } = getRecords(games.values())
	const extraStats: ExtraStat[] = []
	if (moonShooter) {
		extraStats.push({
			label: 'Moon shots',
			value: (
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-4 shrink-0 rounded-full border-2 border-ink"
						style={{ background: playerColor(moonShooter.colorIndex) }}
					/>
					{moonShooter.name}, {moonShooter.count}
					{moonShots > moonShooter.count && ` of ${moonShots}`}
				</span>
			),
		})
	}
	if (handsPlayed > 0) extraStats.push({ label: 'Hands played', value: handsPlayed })

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			lowWins
			onNewGame={(table) => {
				if (!table) return addGame()
				const setup = lastSetup(table.map((p) => p.id))
				return addGame(
					table,
					setup && {
						targetScore: setup.targetScore,
						moonRule: setup.moonRule,
						jackOfDiamonds: setup.jackOfDiamonds,
					},
				)
			}}
			onDeleteGame={deleteGame}
			extraStats={extraStats}
		/>
	)
}

export default HeartsList
