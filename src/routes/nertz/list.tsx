import GameLanding from '@/components/game/landing/game-landing'
import type { GameEntry } from '@/lib/games'
import { addGame, deleteGame, summarizeGame, useNertzStore } from '@/stores/nertz-store'

const NertzList = ({ game }: { game: GameEntry }) => {
	const games = useNertzStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
		/>
	)
}

export default NertzList
