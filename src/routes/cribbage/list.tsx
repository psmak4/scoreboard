import { CribbageBoardArt } from '@/components/game/icons'
import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import {
	WINNING_SCORE,
	addGame,
	deleteGame,
	tallyPegs,
	useCribbageStore,
} from '@/stores/cribbage-store'

const CribbageList = () => {
	const games = useCribbageStore((state) => state.games)

	return (
		<SavedGamesList
			title="Cribbage"
			path="/cribbage"
			art={<CribbageBoardArt className="animate-wiggle w-32" />}
			emptyHint="Grab the board and a deck. First peg to 121 wins."
			games={games}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			chips={(game) => game.players}
			status={(game) => {
				const { scores, winnerId } = tallyPegs(game)
				const winner = game.players.find((p) => p.id === winnerId)
				const leaderTotal = Math.max(0, ...[...scores.values()].map((s) => s.total))
				const leaders = game.players.filter((p) => scores.get(p.id)?.total === leaderTotal)

				if (winner) return <WonBadge>{winner.name} won</WonBadge>
				return (
					<>
						<ProgressBadge>
							{game.pegs.length === 0
								? `To ${WINNING_SCORE} · Not started`
								: `To ${WINNING_SCORE} · In play`}
						</ProgressBadge>
						{game.pegs.length > 0 && (
							<StatusNote>
								{leaders.length === 1
									? `${leaders[0].name} leads with ${leaderTotal}`
									: `Tied at ${leaderTotal}`}
							</StatusNote>
						)}
					</>
				)
			}}
		/>
	)
}

export default CribbageList
