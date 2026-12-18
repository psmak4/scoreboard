import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import RoundDialog from '@/components/wild-card/round-dialog'
import SetupDialog from '@/components/wild-card/setup-dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor } from '@/lib/player-colors'
import { formatScore } from '@/lib/share-result'
import {
	addPlayer,
	deletePlayer,
	endGame,
	endReason,
	getWinners,
	goalLabel,
	keepPlaying,
	playAgain,
	rankPlayers,
	scorePlayers,
	summarizeGame,
	titleOf,
	useWildCardStore,
	winsLabel,
	type WildCardGame,
} from '@/stores/wild-card-store'
import { FlagIcon, RotateCcwIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const signed = (n: number) => (n > 0 ? `+${n}` : formatScore(n))

const roundsText = (n: number) => `${n} ${n === 1 ? 'round' : 'rounds'}`

/** How the game ends, and how close it is: a strip of rounds, or the leader against the target. */
const GoalStrip = ({ game }: { game: WildCardGame }) => {
	if (game.goal === 'rounds') {
		return (
			<div className="pop flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3">
				<span className="shrink-0 text-sm font-extrabold">Rounds</span>
				<ol className="flex flex-1 flex-wrap gap-1.5" aria-label="Rounds">
					{Array.from({ length: game.roundCount }, (_, idx) => {
						const round = idx + 1
						const played = round <= game.rounds
						const isNext = round === game.rounds + 1
						return (
							<li
								key={round}
								aria-label={`Round ${round}${played ? ', played' : isNext ? ', up next' : ''}`}
								className={cn(
									'grid size-7 place-items-center rounded-full border-2 border-ink text-xs font-black tabular-nums',
									played
										? 'bg-mint'
										: isNext
											? 'bg-sun'
											: 'bg-background text-foreground/60',
								)}
							>
								{round}
							</li>
						)
					})}
				</ol>
			</div>
		)
	}
	if (game.goal === 'target') {
		const totals = scorePlayers(game).map((p) => p.total)
		const top = totals.length ? Math.max(...totals) : 0
		const share = Math.max(0, Math.min(1, top / game.targetScore))
		return (
			<div className="pop space-y-2 rounded-2xl bg-card px-4 py-3">
				<div className="flex items-baseline justify-between gap-2 text-sm font-extrabold">
					<span>First to {game.targetScore.toLocaleString('en-US')} ends it</span>
					<span className="tabular-nums">Top score {formatScore(top)}</span>
				</div>
				<div
					className="h-4 overflow-hidden rounded-full border-2 border-ink bg-background"
					role="progressbar"
					aria-label="Top score toward the target"
					aria-valuemin={0}
					aria-valuemax={game.targetScore}
					aria-valuenow={Math.max(0, Math.min(top, game.targetScore))}
				>
					<div className="h-full bg-mint" style={{ width: `${share * 100}%` }} />
				</div>
			</div>
		)
	}
	return null
}

const WildCardDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useWildCardStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/wild-card" />

	const winners = getWinners(game)
	const reason = endReason(game)
	const isOver = reason !== null
	const winnerIds = new Set(winners.map((p) => p.id))
	const roundNumbers = Array.from({ length: game.rounds }, (_, idx) => idx + 1)
	const standings = rankPlayers(game)
	const players = scorePlayers(game)
	const title = titleOf(game)

	return (
		<section className="space-y-6">
			<BackLink to="/wild-card" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="min-w-0 text-5xl break-words">{title}</h1>
				<div className="flex flex-wrap items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{game.rounds === 0
							? 'Not started'
							: isOver
								? 'Final'
								: game.goal === 'rounds'
									? `${game.rounds} of ${game.roundCount} played`
									: `${roundsText(game.rounds)} played`}
					</span>
					<SetupDialog game={game} />
				</div>
			</div>

			{isOver && winners.length > 0 && (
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
								{formatScore(winners[0].total)} points over{' '}
								{roundsText(game.rounds)}
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/wild-card"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and setup, fresh scores."
					/>
					{reason === 'ended' && (
						<Button
							variant="outline"
							size="sm"
							className="mt-3"
							onClick={() => keepPlaying(game.id)}
						>
							<RotateCcwIcon strokeWidth={3} aria-hidden="true" />
							Not done? Keep playing
						</Button>
					)}
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone at the table, then score the first round. {winsLabel(game)},{' '}
						{goalLabel(game).toLowerCase()}.
					</p>
					<div className="flex flex-wrap justify-center gap-3">
						<AddPlayerDialog
							onAdd={(seat) => addPlayer(seat, game.id)}
							seated={game.players}
						/>
						<SetupDialog
							game={game}
							trigger={
								<Button size="lg" variant="outline">
									<SlidersHorizontalIcon strokeWidth={3} />
									Name it & set rules
								</Button>
							}
						/>
					</div>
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
												losing={
													game.rounds === 0
														? 'their seat'
														: `their ${formatScore(player.total)} points`
												}
												onRemove={() => deletePlayer(player.id, game.id)}
											/>
										)}
									</div>
									<span
										key={player.total}
										className="animate-score-pop inline-block origin-left font-heading text-5xl leading-tight tabular-nums"
									>
										{formatScore(player.total)}
									</span>
									<div className="flex items-center justify-between gap-2 text-sm font-extrabold">
										<span>
											{lastScore === undefined
												? 'No rounds yet'
												: lastScore === null
													? 'Sat out last round'
													: `Last ${signed(lastScore)}`}
										</span>
										{game.rounds > 0 && (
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

					<GoalStrip game={game} />

					{!isOver && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<RoundDialog game={game} className="w-full sm:flex-1" />
							<AddPlayerDialog
								onAdd={(seat) => addPlayer(seat, game.id)}
								seated={game.players}
								className="h-14 sm:w-48"
							/>
							{game.rounds > 0 && (
								<Button
									size="lg"
									variant="outline"
									className="h-14 sm:w-40"
									onClick={() => endGame(game.id)}
								>
									<FlagIcon strokeWidth={3} aria-hidden="true" />
									End game
								</Button>
							)}
						</div>
					)}

					{game.rounds > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Round by round</h2>
								<p className="text-sm font-bold text-muted-foreground">
									Tap a round to fix or delete it.
								</p>
							</div>
							<div className="pop overflow-x-auto rounded-2xl bg-card">
								<table className="w-full border-collapse text-base">
									<thead>
										<tr className="border-b-3 border-ink bg-background">
											<th
												scope="col"
												className="sticky left-0 bg-background px-3 py-2 text-left font-black"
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
												className="sticky right-0 bg-background px-3 py-2 text-right font-black shadow-[inset_3px_0_0_var(--ink)]"
											>
												Total
											</th>
										</tr>
									</thead>
									<tbody>
										{players.map((player) => (
											<tr
												key={player.id}
												className="border-b-2 border-foreground/15 last:border-0"
											>
												<th
													scope="row"
													className="sticky left-0 bg-card px-3 py-2 text-left font-extrabold whitespace-nowrap"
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
													const score = player.scores[round - 1]
													return (
														<td
															key={`round-${round}`}
															className="px-3 py-2 text-right font-bold tabular-nums"
														>
															{score === null ||
															score === undefined ? (
																<span
																	className="text-muted-foreground"
																	aria-label="Sat out"
																>
																	–
																</span>
															) : (
																formatScore(score)
															)}
														</td>
													)
												})}
												<td className="sticky right-0 bg-card px-3 py-2 text-right font-heading text-xl tabular-nums shadow-[inset_3px_0_0_var(--ink)]">
													{formatScore(player.total)}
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

export default WildCardDetails
