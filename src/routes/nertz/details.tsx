import AddPlayerDialog from '@/components/nertz/add-player-dialog'
import AddRoundDialog from '@/components/nertz/add-round-dialog'
import { Button } from '@/components/ui/button'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { deletePlayer, getWinners, useNertzStore } from '@/stores/nertz-store'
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

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerNames = new Set(winners.map((p) => p.name))
	const roundNumbers = Array.from({ length: game.rounds }, (_, idx) => idx + 1)

	return (
		<>
			<Link to={'/nertz'}>&lt;- List</Link>
			<div>Target: {game.targetScore}</div>
			{isOver && (
				<div role="status" className="rounded-md border p-3 font-semibold">
					{winners.length === 1
						? `🏆 ${winners[0].name} wins with ${winners[0].total} points!`
						: `🏆 Tie at ${winners[0].total} points: ${winners.map((p) => p.name).join(', ')}`}
				</div>
			)}
			<div className="flex gap-2">
				<AddPlayerDialog id={game.id} />
				<AddRoundDialog game={game} disabled={isOver} />
			</div>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Player</TableHead>
						{roundNumbers.map((round) => (
							<TableHead key={`round-${round}`}>R{round}</TableHead>
						))}
						<TableHead>Total</TableHead>
						<TableHead></TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{game.players.map((player) => {
						// A player who joined mid-game has no scores for the earlier rounds.
						const missedRounds = game.rounds - player.scores.length
						const isWinner = winnerNames.has(player.name)

						return (
							<TableRow
								key={player.name}
								className={isWinner ? 'font-semibold' : undefined}
							>
								<TableCell>
									{isWinner && '🏆 '}
									{player.name}
								</TableCell>
								{roundNumbers.map((round) => (
									<TableCell key={`round-${round}`}>
										{round > missedRounds
											? player.scores[round - 1 - missedRounds]
											: '–'}
									</TableCell>
								))}
								<TableCell>{player.total}</TableCell>
								<TableCell>
									<Button onClick={() => deletePlayer(player.name, game.id)}>
										Delete
									</Button>
								</TableCell>
							</TableRow>
						)
					})}
				</TableBody>
			</Table>
		</>
	)
}

export default NertzDetails
