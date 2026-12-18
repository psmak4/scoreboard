import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import RoundDialog from '@/components/skyjo/round-dialog'
import RulesDialog from '@/components/skyjo/rules-dialog'
import { joinNames, ordinal, playerColor, rankByLowestTotal } from '@/lib/player-colors'
import { plural } from '@/lib/seats'
import {
	addPlayer,
	deletePlayer,
	getWinners,
	MAX_PLAYERS,
	MIN_PLAYERS,
	playAgain,
	scorePlayers,
	summarizeGame,
	useSkyjoStore,
	type SkyjoGame,
} from '@/stores/skyjo-store'
import { FlagIcon } from 'lucide-react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

/** The house rules this game is using, as chips under the title. */
const RuleChips = ({ game }: { game: SkyjoGame }) => (
	<ul className="flex flex-wrap gap-2 text-sm font-extrabold" aria-label="House rules">
		<li className="rounded-full border-2 border-ink bg-card px-2.5 py-0.5">
			{game.doubleEnder ? 'Round ender doubles if not lowest' : 'No doubling'}
		</li>
	</ul>
)

const SkyjoDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useSkyjoStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/skyjo" />

	const players = scorePlayers(game)
	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerIds = new Set(winners.map((p) => p.id))
	const roundNumbers = Array.from({ length: game.rounds }, (_, idx) => idx + 1)
	const standings = rankByLowestTotal(players)
	const needed = MIN_PLAYERS - game.players.length

	return (
		<section className="space-y-6">
			<BackLink to="/skyjo" />

			<div className="space-y-3">
				<div className="flex flex-wrap items-end justify-between gap-3">
					<h1 className="text-5xl">Skyjo</h1>
					<div className="flex items-center gap-2">
						<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
							{game.rounds === 0
								? 'Not started'
								: isOver
									? 'Final'
									: `Round ${game.rounds}`}
						</span>
						<RulesDialog game={game} />
					</div>
				</div>
				<RuleChips game={game} />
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
								Lowest score, {winners[0].total} points over{' '}
								{plural(game.rounds, 'round')}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/skyjo"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and house rules, fresh scores."
					/>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add {MIN_PLAYERS} to {MAX_PLAYERS} players before the first deal. Lowest
						score wins.
					</p>
					<AddPlayerDialog
						onAdd={(seat) => addPlayer(seat, game.id)}
						seated={game.players}
						maxPlayers={MAX_PLAYERS}
					/>
				</div>
			) : (
				<>
					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => {
							const isWinner = winnerIds.has(player.id)
							const toGo = game.targetScore - player.total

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
											{game.rounds === 0
												? 'No rounds yet'
												: toGo > 0
													? `${toGo} to ${game.targetScore}`
													: `Over ${game.targetScore}`}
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

					{!isOver && (
						<div className="space-y-2">
							<div className="flex flex-col gap-3 sm:flex-row">
								<RoundDialog game={game} className="w-full sm:flex-1" />
								{/* Low score wins, so nobody can join after skipping rounds. */}
								{game.rounds === 0 && game.players.length < MAX_PLAYERS && (
									<AddPlayerDialog
										onAdd={(seat) => addPlayer(seat, game.id)}
										seated={game.players}
										maxPlayers={MAX_PLAYERS}
										className="h-14 sm:w-48"
									/>
								)}
							</div>
							{needed > 0 && (
								<p className="text-sm font-bold text-muted-foreground">
									Skyjo needs {plural(needed, 'more player')} to deal.
								</p>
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
												className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-background px-3 py-2 text-right font-black"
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
													const doubled =
														score !== player.hands[round - 1]
													return (
														<td
															key={`round-${round}`}
															className="px-3 py-2 text-right font-bold tabular-nums whitespace-nowrap"
														>
															{game.enders[round - 1] ===
																player.id && (
																<FlagIcon
																	className="mr-1 inline size-3.5 align-[-2px]"
																	strokeWidth={2.5}
																	aria-label="Ended the round"
																/>
															)}
															{doubled ? (
																<span
																	title={`${player.hands[round - 1]} doubled`}
																>
																	{score}
																	<span className="ml-0.5 rounded border-2 border-ink bg-sun px-0.5 align-[1px] text-[10px] leading-none font-black text-ink">
																		×2
																	</span>
																</span>
															) : (
																score
															)}
														</td>
													)
												})}
												<td className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-card px-3 py-2 text-right font-heading text-xl tabular-nums">
													{player.total}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
							<p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-muted-foreground">
								<span className="inline-flex items-center gap-1">
									<FlagIcon className="size-3.5" aria-hidden="true" />
									Ended the round
								</span>
								{game.doubleEnder && (
									<span className="inline-flex items-center gap-1">
										<span className="rounded border-2 border-ink bg-sun px-0.5 text-[10px] leading-none font-black text-ink">
											×2
										</span>
										Doubled, not the lowest
									</span>
								)}
							</p>
						</div>
					)}
				</>
			)}
		</section>
	)
}

export default SkyjoDetails
