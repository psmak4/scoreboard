import AddPlayerDialog from '@/components/game/add-player-dialog'
import Confetti from '@/components/game/confetti'
import { TrophyIcon } from '@/components/game/icons'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import RoundDialog from '@/components/phase10/round-dialog'
import TiebreakDialog from '@/components/phase10/tiebreak-dialog'
import { Button } from '@/components/ui/button'
import { ordinal, playerColor } from '@/lib/player-colors'
import {
	addPlayer,
	currentPhase,
	deletePlayer,
	getOutcome,
	hasFinished,
	PHASES,
	phasesDone,
	rankPlayers,
	setTiebreakWinner,
	totalPoints,
	usePhase10Store,
	type Phase10Game,
	type Phase10Player,
} from '@/stores/phase10-store'
import { ArrowLeftIcon, CheckIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'

type Params = {
	id: string
}

const BackLink = () => (
	<Link
		to={'/phase10'}
		className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<ArrowLeftIcon className="size-4" strokeWidth={3} />
		All games
	</Link>
)

const pointsLabel = (n: number) => `${n} ${n === 1 ? 'pt' : 'pts'}`

const joinNames = (players: Phase10Player[]) => {
	const names = players.map((p) => p.name)
	return names.length <= 2
		? names.join(' and ')
		: `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** A small check badge marking a made phase. */
const MadeBadge = ({ className = 'size-4' }: { className?: string }) => (
	<span
		aria-hidden="true"
		className={`inline-grid shrink-0 place-items-center rounded-full border-2 border-ink bg-mint ${className}`}
	>
		<CheckIcon className="size-2.5" strokeWidth={5} />
	</span>
)

/** All ten phases, with each player's chip on the phase they're working on. */
const PhaseBoard = ({ game }: { game: Phase10Game }) => (
	<div className="space-y-3">
		<h2 className="text-2xl">The phases</h2>
		<ol className="pop divide-y-2 divide-ink/15 overflow-hidden rounded-2xl bg-white">
			{PHASES.map((description, idx) => {
				const phase = idx + 1
				const here = game.players.filter((p) => currentPhase(p) === phase)
				return (
					<li
						key={phase}
						className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2"
					>
						<span
							className={`grid size-8 shrink-0 place-items-center rounded-lg border-2 border-ink font-heading text-lg ${here.length > 0 ? 'bg-sun' : 'bg-butter'}`}
						>
							{phase}
						</span>
						<span className="min-w-0 flex-1 font-extrabold">{description}</span>
						{here.length > 0 && (
							<ul
								className="flex flex-wrap gap-1.5"
								aria-label={`Players on phase ${phase}`}
							>
								{here.map((player) => (
									<li
										key={player.id}
										className="inline-flex items-center gap-1 rounded-full border-2 border-ink px-2 py-0.5 text-xs font-extrabold"
										style={{ background: playerColor(player.colorIndex) }}
									>
										{hasFinished(player) && (
											<CheckIcon className="size-3" strokeWidth={4} />
										)}
										{player.name}
									</li>
								))}
							</ul>
						)}
					</li>
				)
			})}
		</ol>
	</div>
)

const Phase10Details = () => {
	const { id = '' } = useParams<Params>()
	const games = usePhase10Store((state) => state.games)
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

	const outcome = getOutcome(game)
	const isOver = outcome.status !== 'playing'
	const winnerId = outcome.status === 'won' ? outcome.winner.id : null
	const roundNumbers = Array.from({ length: game.rounds }, (_, idx) => idx + 1)
	const standings = rankPlayers(game)

	return (
		<section className="space-y-6">
			<BackLink />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Phase 10</h1>
				<span className="rounded-full border-3 border-ink bg-white px-3 py-1 text-sm font-extrabold">
					{game.rounds === 0 ? 'Not started' : `Round ${game.rounds}`}
				</span>
			</div>

			{outcome.status === 'won' && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-sky p-5 shadow-[6px_6px_0_var(--ink)]"
					>
						<span className="grid size-16 shrink-0 place-items-center rounded-2xl border-3 border-ink bg-sun">
							<TrophyIcon className="size-9" />
						</span>
						<div className="min-w-0 flex-1">
							<p className="font-heading text-3xl leading-none tracking-wide sm:text-4xl">
								{outcome.winner.name} wins!
							</p>
							<p className="mt-1 text-lg font-extrabold">
								All 10 phases with {pointsLabel(totalPoints(outcome.winner))}
								{outcome.viaTiebreak
									? ', then went out first in the replay'
									: ` in ${game.rounds} ${game.rounds === 1 ? 'round' : 'rounds'}`}
							</p>
						</div>
						{outcome.viaTiebreak && (
							<Button
								variant="outline"
								size="sm"
								onClick={() => setTiebreakWinner(null, game.id)}
							>
								Undo
							</Button>
						)}
					</div>
				</div>
			)}

			{outcome.status === 'tied' && (
				<div
					role="status"
					className="pop flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-sun p-4 font-extrabold"
				>
					<div>
						<p className="font-heading text-2xl leading-none tracking-wide">
							Tied at phase 10!
						</p>
						<p className="mt-1">
							{joinNames(outcome.tied)} finished with{' '}
							{pointsLabel(totalPoints(outcome.tied[0]))} each. They replay phase 10,
							and the first to go out wins.
						</p>
					</div>
					<TiebreakDialog gameId={game.id} tied={outcome.tied} />
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-ink/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone at the table, then score the first hand.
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
							const last = player.results[player.results.length - 1]
							const hasPlayed = player.results.some((r) => r !== null)
							const finished = hasFinished(player)
							const phase = currentPhase(player)
							const points = totalPoints(player)

							return (
								<li
									key={player.id}
									className="pop relative flex min-w-0 flex-col rounded-2xl p-3 sm:p-4"
									style={{ background: playerColor(player.colorIndex) }}
								>
									<div className="flex items-center justify-between gap-2">
										<span className="truncate text-lg font-black">
											{player.name}
										</span>
										{!isOver && (
											<RemovePlayerDialog
												name={player.name}
												losing={`their progress (phase ${phase}, ${pointsLabel(points)})`}
												onRemove={() => deletePlayer(player.id, game.id)}
											/>
										)}
									</div>
									<span
										key={phasesDone(player)}
										className="animate-score-pop inline-flex origin-left items-baseline gap-1.5 font-heading leading-tight"
									>
										{finished ? (
											<span className="text-4xl">Done!</span>
										) : (
											<>
												<span className="text-lg">Phase</span>
												<span className="text-5xl tabular-nums">
													{phase}
												</span>
											</>
										)}
									</span>
									<span className="text-sm leading-snug font-bold">
										{finished ? 'Made all 10 phases' : PHASES[phase - 1]}
									</span>
									<div className="mt-auto flex items-center justify-between gap-2 pt-2 text-sm font-extrabold">
										<span
											className="tabular-nums"
											title="Penalty points (lower is better)"
										>
											{pointsLabel(points)}
										</span>
										{game.rounds > 0 && (
											<span className="inline-flex items-center gap-0.5">
												{player.id === winnerId && (
													<TrophyIcon className="size-4" />
												)}
												{ordinal(rank)}
											</span>
										)}
									</div>
									<span className="text-xs font-bold">
										{!hasPlayed
											? 'No hands yet'
											: !last
												? 'Sat out last hand'
												: `Last hand: ${last.completed ? 'made it' : 'missed'}, +${last.points}`}
									</span>
								</li>
							)
						})}
					</ul>

					{!isOver && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<RoundDialog game={game} className="w-full sm:flex-1" />
							<AddPlayerDialog
								onAdd={(name) => addPlayer(name, game.id)}
								className="h-14 sm:w-48"
							/>
						</div>
					)}

					<PhaseBoard game={game} />

					{game.rounds > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Round by round</h2>
								<p className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
									<MadeBadge /> made the phase. Tap a round to fix or delete it.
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
											{roundNumbers.map((round) => (
												<th
													key={`round-${round}`}
													scope="col"
													className="px-3 py-2 text-right font-black whitespace-nowrap"
												>
													<RoundDialog game={game} round={round} />
												</th>
											))}
											<th
												scope="col"
												className="sticky right-0 bg-butter px-3 py-2 text-right font-black shadow-[inset_3px_0_0_var(--ink)]"
											>
												Points
											</th>
										</tr>
									</thead>
									<tbody>
										{game.players.map((player) => (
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
												{roundNumbers.map((round) => {
													const result = player.results[round - 1]
													return (
														<td
															key={`round-${round}`}
															className="px-3 py-2 text-right font-bold whitespace-nowrap tabular-nums"
														>
															{result ? (
																<span className="inline-flex items-center gap-1.5">
																	{result.completed && (
																		<MadeBadge />
																	)}
																	{result.points}
																	<span className="sr-only">
																		{result.completed
																			? ', made phase'
																			: ', missed phase'}
																	</span>
																</span>
															) : (
																// Blank for rounds they sat out (e.g. before joining).
																'–'
															)}
														</td>
													)
												})}
												<td className="sticky right-0 bg-white px-3 py-2 text-right font-heading text-xl tabular-nums shadow-[inset_3px_0_0_var(--ink)]">
													{totalPoints(player)}
												</td>
											</tr>
										))}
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

export default Phase10Details
