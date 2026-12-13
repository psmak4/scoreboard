import { useNertzStore, addGame } from '@/stores/nertz-store'
import { Button } from '@base-ui/react/button'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'

const NertzList = () => {
	const games = useNertzStore((state) => state.games)
	const navigate = useNavigate()

	const handleStartNewGameClick = () => {
		const newGameId = addGame()

		navigate(`/nertz/${newGameId}`)
	}

	useEffect(() => {
		console.log('games', games)
	}, [games])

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
					<li key={id}>
						<Link to={`/nertz/${id}`}>{game.createdAt.toLocaleString()}</Link>
						<div>Players: {game.players.length}</div>
					</li>
				))}
			</ul>
		</>
	)
}

export default NertzList
