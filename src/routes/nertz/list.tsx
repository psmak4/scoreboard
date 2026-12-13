import DeleteGameDialog from '@/components/nertz/delete-game-dialog'
import { useNertzStore, addGame } from '@/stores/nertz-store'
import { Button } from '@base-ui/react/button'
import { Link, useNavigate } from 'react-router'

const NertzList = () => {
	const games = useNertzStore((state) => state.games)
	const navigate = useNavigate()

	const handleStartNewGameClick = () => {
		const newGameId = addGame()

		navigate(`/nertz/${newGameId}`)
	}

	if (games.size === 0) {
		return (
			<>
				<div>There are no games yet.</div>
				<Button onClick={handleStartNewGameClick}>Start a new game!</Button>
			</>
		)
	}

	return (
		<>
			<Button onClick={handleStartNewGameClick}>Start a new game!</Button>
			<ul>
				{[...games.entries()].map(([id, game]) => (
					<li key={id} className="flex items-center gap-4">
						<div>
							<Link to={`/nertz/${id}`}>{game.createdAt.toLocaleString()}</Link>
							<div>Players: {game.players.length}</div>
						</div>
						<DeleteGameDialog game={game} />
					</li>
				))}
			</ul>
		</>
	)
}

export default NertzList
