import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import AddRoundDialog from '@/components/nertz/add-round-dialog'
import EditRoundDialog from '@/components/nertz/edit-round-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import TargetScoreDialog from '@/components/game/target-score-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import { ordinal, playerColor, rankByTotal } from '@/lib/player-colors'
import {
	addPlayer,
	deletePlayer,
	getWinners,
	isTiedAtTarget,
	useNertzStore,
	type NertzGame,
	playAgain,
	summarizeGame,
	MAX_TARGET_SCORE,
	MIN_TARGET_SCORE,
	setTargetScore,
	scorePlayers,
} from '@/stores/nertz-store'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const formatDelta = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0')

/** Each player's marker on a track from 0 to the target score. */
const RaceTrack = ({ game }: { game: NertzGame }) => (
	<div className="pop flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
		<span className="shrink-0 text-sm font-extrabold">Race to {game.targetScore}</span>
		<div className="relative h-4 flex-1 rounded-full border-2 border-ink bg-background">
			{scorePlayers(game).map((player) => {
				const pct = Math.min(100, Math.max(0, (player.total / game.targetScore) * 100))
				return (
					<span
						key={player.id}
						title={`${player.name}: ${player.total}`}
						className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink transition-[left] duration-700 ease-out"
						style={{ left: `${pct}%`, background: playerColor(player.colorIndex) }}
					/>
				)
			})}
		</div>
	</div>
)

const NertzDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useNertzStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/nertz" />

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const isTied = isTiedAtTarget(game)
	const winnerIds = new Set(winners.map((p) => p.id))
	const roundNumbers = Array.from({ length: game.rounds }, (_, idx) => idx + 1)
	const players = scorePlayers(game)
	const standings = rankByTotal(players)

	return (
		<section className="space-y-6">
			<BackLink to="/nertz" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Nertz!</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{game.rounds === 0 ? 'Not started' : `Round ${game.rounds}`}
					</span>
					<TargetScoreDialog
						targetScore={game.targetScore}
						min={MIN_TARGET_SCORE}
						max={MAX_TARGET_SCORE}
						presets={[50, 100, 150, 200]}
						description="The game ends after the round where someone reaches this. Highest total wins."
						onSave={(target) => setTargetScore(target, game.id)}
					/>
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
								{winners[0].name} wins!
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{winners[0].total} points in {game.rounds}{' '}
								{game.rounds === 1 ? 'round' : 'rounds'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/nertz"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and target, fresh scores."
					/>
				</div>
			)}

			{isTied && (
				<div role="status" className="pop rounded-3xl bg-sun p-4 font-extrabold">
					<p className="font-heading text-2xl leading-none tracking-wide">
						Tied for the lead!
					</p>
					<p className="mt-1">Play another hand to break the tie.</p>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone at the table, then score the first round.
					</p>
					<AddPlayerDialog
						onAdd={(seat) => addPlayer(seat, game.id)}
						seated={game.players}
					/>
				</div>
			) : (
				<>
					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => {
							const lastScore = player.scores[player.scores.length - 1]
							const hasPlayed = player.scores.some((s) => s !== null)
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
												losing={`their ${player.total} points`}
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
											{!hasPlayed
												? 'No rounds yet'
												: lastScore === null || lastScore === undefined
													? 'Sat out last round'
													: `Last ${formatDelta(lastScore)}`}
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

					{game.rounds > 0 && <RaceTrack game={game} />}

					{!isOver && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<AddRoundDialog game={game} className="w-full sm:flex-1" />
							<AddPlayerDialog
								onAdd={(seat) => addPlayer(seat, game.id)}
								seated={game.players}
								className="h-14 sm:w-48"
							/>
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
													<EditRoundDialog game={game} round={round} />
												</th>
											))}
											<th
												scope="col"
												className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-background px-3 py-2 text-right font-black"
											>
												Total
											</th>
										</tr>
									</thead>
									<tbody>
										{players.map((player) => {
											return (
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
													{roundNumbers.map((round) => (
														<td
															key={`round-${round}`}
															className="px-3 py-2 text-right font-bold tabular-nums"
														>
															{/* Blank for rounds they sat out (e.g. before joining). */}
															{player.scores[round - 1] ?? '–'}
														</td>
													))}
													<td className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-card px-3 py-2 text-right font-heading text-xl tabular-nums">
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

export default NertzDetails
