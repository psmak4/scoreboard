import { GolfFlagCard } from '@/components/game/icons'
import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import { joinNames, rankByLowestTotal } from '@/lib/player-colors'
import { useGolfStore, addGame, deleteGame, getWinners } from '@/stores/golf-store'

const GolfList = () => {
	const games = useGolfStore((state) => state.games)

	return (
		<SavedGamesList
			title="Golf"
			path="/golf"
			art={<GolfFlagCard className="animate-wiggle w-32" />}
			emptyHint="Deal six cards each, flip two, and tee off."
			games={games}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			chips={(game) => game.players}
			status={(game) => {
				const winners = getWinners(game)
				const leader = rankByLowestTotal(game.players)[0]?.player

				if (winners.length > 0) {
					return (
						<WonBadge>
							{winners.length === 1
								? `${winners[0].name} won`
								: `${joinNames(winners.map((p) => p.name))} tied`}
						</WonBadge>
					)
				}
				return (
					<>
						<ProgressBadge>
							{game.holesPlayed === 0
								? `${game.holeCount} holes · Not started`
								: `${game.holesPlayed} of ${game.holeCount} holes played`}
						</ProgressBadge>
						{game.holesPlayed > 0 && leader && (
							<StatusNote>
								{leader.name} leads with {leader.total}
							</StatusNote>
						)}
					</>
				)
			}}
		/>
	)
}

export default GolfList
