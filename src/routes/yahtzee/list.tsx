import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import { DiceArt } from '@/components/yahtzee/dice-art'
import { joinNames, rankByTotal } from '@/lib/player-colors'
import {
	useYahtzeeStore,
	addGame,
	deleteGame,
	filledCount,
	getWinners,
	withTotal,
	CATEGORIES,
} from '@/stores/yahtzee-store'

const YahtzeeList = () => {
	const games = useYahtzeeStore((state) => state.games)

	return (
		<SavedGamesList
			title="Yahtzee"
			path="/yahtzee"
			art={<DiceArt className="animate-wiggle w-32" />}
			emptyHint="Grab five dice and a cup. Thirteen turns, thirteen boxes."
			games={games}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			chips={(game) => game.players}
			status={(game) => {
				const winners = getWinners(game)
				const leader = rankByTotal(game.players.map(withTotal))[0]?.player
				const turn = Math.min(
					CATEGORIES.length,
					...game.players.map((p) => filledCount(p) + 1),
				)
				const started = game.players.some((p) => filledCount(p) > 0)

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
							{started ? `Turn ${turn} of ${CATEGORIES.length}` : 'Not started'}
						</ProgressBadge>
						{started && leader && (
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

export default YahtzeeList
