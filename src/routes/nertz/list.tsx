import GameLanding from '@/components/game/landing/game-landing'
import type { GameListProps } from '@/lib/games'
import { addGame, deleteGame, summarizeGame, useNertzStore } from '@/stores/nertz-store'

const NertzList = ({ game, view }: GameListProps) => {
	const games = useNertzStore((state) => state.games)

	return (
		<GameLanding
			game={game}
			view={view}
			games={games}
			summarize={summarizeGame}
			onNewGame={addGame}
			onDeleteGame={deleteGame}
		/>
	)
}

export default NertzList
