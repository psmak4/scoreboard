import { SpadeCards } from '@/components/game/icons'
import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import { useSpadesStore, addGame, deleteGame, getStandings, getWinner } from '@/stores/spades-store'

const SpadesList = () => {
	const games = useSpadesStore((state) => state.games)

	return (
		<SavedGamesList
			title="Spades"
			path="/spades"
			art={<SpadeCards className="animate-wiggle w-32" />}
			emptyHint="Pair up, deal thirteen each, and call your bids."
			games={games}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			chips={(game) => game.teams}
			chipsLabel="Teams"
			status={(game) => {
				const winner = getWinner(game)
				const [a, b] = getStandings(game)
				const handCount = game.hands.length

				return (
					<>
						{winner ? (
							<WonBadge>{winner.name} won</WonBadge>
						) : (
							<ProgressBadge>
								{handCount === 0
									? `To ${game.targetScore} · Not started`
									: `${handCount} ${handCount === 1 ? 'hand' : 'hands'} played`}
							</ProgressBadge>
						)}
						{handCount > 0 && (
							<StatusNote tabular>
								{a.total} – {b.total}
							</StatusNote>
						)}
					</>
				)
			}}
		/>
	)
}

export default SpadesList
