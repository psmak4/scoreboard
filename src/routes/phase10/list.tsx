import { PhaseTenCards } from '@/components/game/icons'
import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import {
	addGame,
	currentPhase,
	deleteGame,
	getOutcome,
	rankPlayers,
	usePhase10Store,
} from '@/stores/phase10-store'

const Phase10List = () => {
	const games = usePhase10Store((state) => state.games)

	return (
		<SavedGamesList
			title="Phase 10"
			path="/phase10"
			art={<PhaseTenCards className="animate-wiggle w-32" />}
			emptyHint="Deal ten cards each and start working on phase 1."
			games={games}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
			chips={(game) => game.players}
			status={(game) => {
				const outcome = getOutcome(game)
				const leader = rankPlayers(game)[0]?.player

				if (outcome.status === 'won') return <WonBadge>{outcome.winner.name} won</WonBadge>
				if (outcome.status === 'tied') {
					return <ProgressBadge highlight>Tied at phase 10</ProgressBadge>
				}
				return (
					<>
						<ProgressBadge>
							{game.rounds === 0 ? 'Not started' : `Round ${game.rounds} played`}
						</ProgressBadge>
						{game.rounds > 0 && leader && (
							<StatusNote>
								{leader.name} leads on phase {currentPhase(leader)}
							</StatusNote>
						)}
					</>
				)
			}}
		/>
	)
}

export default Phase10List
