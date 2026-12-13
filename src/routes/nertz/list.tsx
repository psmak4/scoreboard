import { CardFan } from '@/components/game/icons'
import SavedGamesList, { ProgressBadge, WonBadge } from '@/components/game/saved-games-list'
import { useNertzStore, addGame, deleteGame, getWinners } from '@/stores/nertz-store'

const NertzList = () => {
	const games = useNertzStore((state) => state.games)

	return (
		<SavedGamesList
			title="Nertz!"
			path="/nertz"
			art={<CardFan className="animate-wiggle w-32" />}
			emptyHint="Shuffle up, deal out your Nertz piles, and start one."
			games={games}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			chips={(game) => game.players}
			status={(game) => {
				const winners = getWinners(game)
				return winners.length > 0 ? (
					<WonBadge>{winners[0].name} won</WonBadge>
				) : (
					<ProgressBadge>
						{game.rounds === 0 ? 'Not started' : `Round ${game.rounds} played`}
					</ProgressBadge>
				)
			}}
		/>
	)
}

export default NertzList
