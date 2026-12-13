import AddPlayerDialog from '@/components/game/add-player-dialog'
import AddHoleDialog from '@/components/golf/add-hole-dialog'
import EditHoleDialog from '@/components/golf/edit-hole-dialog'
import HoleCountDialog from '@/components/golf/hole-count-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import { TrophyIcon } from '@/components/game/icons'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor, rankByLowestTotal } from '@/lib/player-colors'
import {
	addPlayer,
	deletePlayer,
	getWinners,
	useGolfStore,
	type GolfGame,
} from '@/stores/golf-store'
import { ArrowLeftIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'

type Params = {
	id: string
}

const BackLink = () => (
	<Link
		to={'/golf'}
		className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<ArrowLeftIcon className="size-4" strokeWidth={3} />
		All games
	</Link>
)

const formatDelta = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0')

/** One flag per hole: played holes are filled in and the next one is highlighted. */
const Course = ({ game }: { game: GolfGame }) => (
	<div className="pop flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-white px-4 py-3">
		<span className="shrink-0 text-sm font-extrabold">The course</span>
		<ol className="flex flex-1 flex-wrap gap-1.5" aria-label="Holes">
			{Array.from({ length: game.holeCount }, (_, idx) => {
				const hole = idx + 1
				const played = hole <= game.holesPlayed
				const isNext = hole === game.holesPlayed + 1
				return (
					<li
						key={hole}
						aria-label={`Hole ${hole}${played ? ', played' : isNext ? ', up next' : ''}`}
						className={cn(
							'grid size-7 place-items-center rounded-full border-2 border-ink text-xs font-black tabular-nums',
							played ? 'bg-mint' : isNext ? 'bg-sun' : 'bg-butter text-ink/60',
						)}
					>
						{hole}
					</li>
				)
			})}
		</ol>
	</div>
)

const GolfDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useGolfStore((state) => state.games)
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

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerIds = new Set(winners.map((p) => p.id))
	const holeNumbers = Array.from({ length: game.holesPlayed }, (_, idx) => idx + 1)
	const standings = rankByLowestTotal(game.players)
	const holesLabel = `${game.holesPlayed} ${game.holesPlayed === 1 ? 'hole' : 'holes'}`

	return (
		<section className="space-y-6">
			<BackLink />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Golf</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-white px-3 py-1 text-sm font-extrabold">
						{game.holesPlayed === 0
							? 'Not started'
							: isOver
								? 'Final'
								: `${game.holesPlayed} of ${game.holeCount} played`}
					</span>
					<HoleCountDialog game={game} />
				</div>
			</div>

			{isOver && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-sky p-5 shadow-[6px_6px_0_var(--ink)]"
					>
						<span className="grid size-16 shrink-0 place-items-center rounded-2xl border-3 border-ink bg-sun">
							<TrophyIcon className="size-9" />
						</span>
						<div>
							<p className="font-heading text-3xl leading-none tracking-wide sm:text-4xl">
								{winners.length === 1
									? `${winners[0].name} wins!`
									: `${joinNames(winners.map((p) => p.name))} tie!`}
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{winners[0].total} points over {holesLabel}
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-ink/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone at the table before teeing off. Lowest score wins.
					</p>
					<AddPlayerDialog onAdd={(name) => addPlayer(name, game.id)} />
				</div>
			) : (
				<>
					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => {
							const lastScore = player.scores[player.scores.length - 1]
							const isWinner = winnerIds.has(player.id)

							return (
								<li
									key={player.id}
									className="pop relative flex min-w-0 flex-col rounded-2xl p-3 transition-transform sm:p-4"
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
													game.holesPlayed === 0
														? 'their seat'
														: `their ${player.total} points`
												}
												onRemove={() => deletePlayer(player.id, game.id)}
											/>
										)}
									</div>
									<span
										key={player.total}
										className="animate-score-pop inline-block origin-left font-heading text-5xl leading-tight tabular-nums"
									>
										{player.total}
									</span>
									<div className="flex items-center justify-between gap-2 text-sm font-extrabold">
										<span>
											{lastScore === undefined
												? 'No holes yet'
												: `Last ${formatDelta(lastScore)}`}
										</span>
										{game.holesPlayed > 0 && (
											<span className="inline-flex items-center gap-0.5">
												{isWinner && <TrophyIcon className="size-4" />}
												{ordinal(rank)}
											</span>
										)}
									</div>
								</li>
							)
						})}
					</ul>

					<Course game={game} />

					{!isOver && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<AddHoleDialog game={game} className="w-full sm:flex-1" />
							{/* Low score wins, so nobody can join after skipping holes. */}
							{game.holesPlayed === 0 && (
								<AddPlayerDialog
									onAdd={(name) => addPlayer(name, game.id)}
									className="h-14 sm:w-48"
								/>
							)}
						</div>
					)}

					{game.holesPlayed > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Hole by hole</h2>
								<p className="text-sm font-bold text-muted-foreground">
									Tap a hole to fix or delete it.
								</p>
							</div>
							<div className="pop overflow-x-auto rounded-2xl bg-white">
								<table className="w-full border-collapse text-base">
									<thead>
										<tr className="border-b-3 border-ink bg-butter">
											<th
												scope="col"
												className="sticky left-0 bg-butter px-3 py-2 text-left font-black"
											>
												Player
											</th>
											{holeNumbers.map((hole) => (
												<th
													key={`hole-${hole}`}
													scope="col"
													className="px-3 py-2 text-right font-black whitespace-nowrap"
												>
													<EditHoleDialog game={game} hole={hole} />
												</th>
											))}
											<th
												scope="col"
												className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-butter px-3 py-2 text-right font-black"
											>
												Total
											</th>
										</tr>
									</thead>
									<tbody>
										{game.players.map((player) => {
											return (
												<tr
													key={player.id}
													className="border-b-2 border-ink/15 last:border-0"
												>
													<th
														scope="row"
														className="sticky left-0 bg-white px-3 py-2 text-left font-extrabold whitespace-nowrap"
													>
														<span className="inline-flex items-center gap-2">
															<span
																aria-hidden="true"
																className="size-3.5 rounded-full border-2 border-ink"
																style={{
																	background: playerColor(
																		player.colorIndex,
																	),
																}}
															/>
															{player.name}
														</span>
													</th>
													{holeNumbers.map((hole) => (
														<td
															key={`hole-${hole}`}
															className="px-3 py-2 text-right font-bold tabular-nums"
														>
															{player.scores[hole - 1]}
														</td>
													))}
													<td className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-white px-3 py-2 text-right font-heading text-xl tabular-nums">
														{player.total}
													</td>
												</tr>
											)
										})}
									</tbody>
								</table>
							</div>
						</div>
					)}
				</>
			)}
		</section>
	)
}

export default GolfDetails
