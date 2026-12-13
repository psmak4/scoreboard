import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import { TrophyIcon } from '@/components/game/icons'
import EditPegDialog from '@/components/cribbage/edit-peg-dialog'
import PegBoard from '@/components/cribbage/peg-board'
import PointsDialog from '@/components/cribbage/points-dialog'
import { Button } from '@/components/ui/button'
import { playerColor } from '@/lib/player-colors'
import {
	MAX_SIDES,
	WINNING_SCORE,
	addPeg,
	addPlayer,
	deletePlayer,
	skunkLevel,
	tallyPegs,
	undoLastPeg,
	useCribbageStore,
	type CribbageGame,
} from '@/stores/cribbage-store'
import { ArrowLeftIcon, Undo2Icon } from 'lucide-react'
import { Link, useParams } from 'react-router'

type Params = {
	id: string
}

/** Pegging scores come in small steps, so these are one tap. */
const QUICK_POINTS = [1, 2, 3, 4, 5, 6]

const BackLink = () => (
	<Link
		to={'/cribbage'}
		className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<ArrowLeftIcon className="size-4" strokeWidth={3} />
		All games
	</Link>
)

/** Every peg move, newest first, with the running total after it. Tap one to fix it. */
const History = ({ game }: { game: CribbageGame }) => {
	const players = new Map(game.players.map((p) => [p.id, p]))
	const running = new Map<string, number>()
	const rows = game.pegs.map((peg, index) => {
		const total = Math.min((running.get(peg.playerId) ?? 0) + peg.points, WINNING_SCORE)
		running.set(peg.playerId, total)
		return { peg, total, number: index + 1 }
	})

	return (
		<div className="space-y-3">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h2 className="text-2xl">Score log</h2>
				<p className="text-sm font-bold text-muted-foreground">
					Tap a score to fix or delete it.
				</p>
			</div>
			<ol
				className="pop max-h-96 overflow-y-auto rounded-2xl bg-white p-1.5"
				aria-label="Score log"
			>
				{rows.reverse().map(({ peg, total, number }) => {
					const player = players.get(peg.playerId)
					if (!player) return null
					return (
						<li key={peg.id}>
							<EditPegDialog game={game} peg={peg}>
								<span className="w-8 shrink-0 text-right text-sm font-bold text-muted-foreground tabular-nums">
									{number}
								</span>
								<span
									aria-hidden="true"
									className="size-3.5 shrink-0 rounded-full border-2 border-ink"
									style={{ background: playerColor(player.colorIndex) }}
								/>
								<span className="min-w-0 flex-1 truncate font-extrabold">
									{player.name}
								</span>
								<span className="font-heading text-xl tabular-nums">
									+{peg.points}
								</span>
								<span className="w-16 text-right text-sm font-bold text-muted-foreground tabular-nums">
									→ {total}
								</span>
							</EditPegDialog>
						</li>
					)
				})}
			</ol>
		</div>
	)
}

const CribbageDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useCribbageStore((state) => state.games)
	const game = games.get(id)

	if (!game) {
		return (
			<section className="space-y-4">
				<BackLink />
				<div className="pop rounded-3xl bg-white p-6">
					<h1 className="text-3xl">Game not found</h1>
					<p className="mt-1 font-bold text-muted-foreground">
						It may have been deleted on this device.
					</p>
				</div>
			</section>
		)
	}

	const { scores, winnerId } = tallyPegs(game)
	const winner = game.players.find((p) => p.id === winnerId)
	const isOver = winner !== undefined
	const hasStarted = game.pegs.length > 0
	const lastPeg = game.pegs.at(-1)
	const lastPlayer = game.players.find((p) => p.id === lastPeg?.playerId)
	const losers = game.players.filter((p) => p.id !== winnerId)
	const skunked = losers.filter((p) => skunkLevel(scores.get(p.id)?.total ?? 0) !== 'none')

	return (
		<section className="space-y-6">
			<BackLink />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Cribbage</h1>
				<span className="rounded-full border-3 border-ink bg-white px-3 py-1 text-sm font-extrabold">
					{!hasStarted ? 'Not started' : isOver ? 'Final' : `First to ${WINNING_SCORE}`}
				</span>
			</div>

			{winner && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-tangerine p-5 shadow-[6px_6px_0_var(--ink)]"
					>
						<span className="grid size-16 shrink-0 place-items-center rounded-2xl border-3 border-ink bg-sun">
							<TrophyIcon className="size-9" />
						</span>
						<div>
							<p className="font-heading text-3xl leading-none tracking-wide sm:text-4xl">
								{winner.name} wins!
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{skunked.length === 0
									? `Pegged out at ${WINNING_SCORE}`
									: skunked
											.map((p) => {
												const total = scores.get(p.id)?.total ?? 0
												return `${p.name} ${skunkLevel(total) === 'double' ? 'double skunked' : 'skunked'} at ${total}`
											})
											.join(', ')}
							</p>
						</div>
					</div>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-ink/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add two or three players. Playing in teams? Add each team as one player,
						like "Ann & Bob".
					</p>
					<AddPlayerDialog onAdd={(name) => addPlayer(name, game.id)} />
				</div>
			) : (
				<>
					<ul
						className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
						aria-label="Players"
					>
						{game.players.map((player) => {
							const score = scores.get(player.id) ?? { total: 0, previous: 0 }
							const toGo = WINNING_SCORE - score.total

							return (
								<li
									key={player.id}
									className="pop flex min-w-0 flex-col gap-2 rounded-2xl p-3 sm:p-4"
									style={{ background: playerColor(player.colorIndex) }}
								>
									<div className="flex items-center justify-between gap-2">
										<span className="truncate text-lg font-black">
											{player.name}
										</span>
										{!isOver && (
											<RemovePlayerDialog
												name={player.name}
												losing={
													hasStarted
														? `their ${score.total} points`
														: 'their seat'
												}
												onRemove={() => deletePlayer(player.id, game.id)}
											/>
										)}
									</div>
									<div className="flex items-baseline justify-between gap-2">
										<span
											key={score.total}
											className="animate-score-pop inline-block origin-left font-heading text-5xl leading-tight tabular-nums"
										>
											{score.total}
										</span>
										<span className="text-sm font-extrabold">
											{player.id === winnerId ? (
												<span className="inline-flex items-center gap-1">
													<TrophyIcon className="size-4" />
													Winner
												</span>
											) : (
												`${toGo} to go`
											)}
										</span>
									</div>
									{!isOver && game.players.length >= 2 && (
										<div
											className="flex flex-wrap gap-1.5"
											role="group"
											aria-label={`Peg points for ${player.name}`}
										>
											{QUICK_POINTS.map((points) => (
												<Button
													key={points}
													variant="outline"
													size="sm"
													className="w-10 px-0"
													aria-label={`Add ${points} for ${player.name}`}
													onClick={() =>
														addPeg(player.id, points, game.id)
													}
												>
													+{points}
												</Button>
											))}
											<PointsDialog gameId={game.id} player={player} />
										</div>
									)}
								</li>
							)
						})}
					</ul>

					{game.players.length === 1 && (
						<p className="font-bold text-muted-foreground">
							Add at least one more player to start pegging.
						</p>
					)}

					<PegBoard players={game.players} scores={scores} />

					<div className="flex flex-col gap-3 sm:flex-row">
						{lastPeg && lastPlayer && (
							<Button
								variant="secondary"
								size="lg"
								className="w-full sm:flex-1"
								onClick={() => undoLastPeg(game.id)}
							>
								<Undo2Icon />
								Undo {lastPlayer.name} +{lastPeg.points}
							</Button>
						)}
						{/* It's a race, so nobody can join once the pegs are moving. */}
						{!hasStarted && game.players.length < MAX_SIDES && (
							<AddPlayerDialog
								onAdd={(name) => addPlayer(name, game.id)}
								className="h-14 sm:w-48"
							/>
						)}
					</div>

					{hasStarted && <History game={game} />}
				</>
			)}
		</section>
	)
}

export default CribbageDetails
