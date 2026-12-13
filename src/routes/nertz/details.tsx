import AddPlayerDialog from '@/components/nertz/add-player-dialog'
import { Button } from '@/components/ui/button'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { deletePlayer, useNertzStore } from '@/stores/nertz-store'
import { Link, useParams } from 'react-router'

type Params = {
	id: string
}

const NertzDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useNertzStore((state) => state.games)
	const game = games.get(id)

	if (!game) {
		return (
			<>
				<Link to={'/nertz'}>&lt;- List</Link>
				<div>Game not found.</div>
			</>
		)
	}

	return (
		<>
			<Link to={'/nertz'}>&lt;- List</Link>
			<div>Target: {game.targetScore}</div>
			<AddPlayerDialog id={game.id} />
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Player</TableHead>
						{new Array(game.rounds).fill(null).map((_, idx) => (
							<TableHead key={`round-${idx}`}></TableHead>
						))}
						<TableHead>Total</TableHead>
						<TableHead></TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{game.players.map((player) => (
						<TableRow key={player.name}>
							<TableCell>{player.name}</TableCell>
							{player.scores.map((score) => (
								<TableCell>{score.toString()}</TableCell>
							))}
							<TableCell>{player.total}</TableCell>
							<TableCell>
								<Button onClick={() => deletePlayer(player.name, game.id)}>
									Delete
								</Button>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</>
	)
}

export default NertzDetails
