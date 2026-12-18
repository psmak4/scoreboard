import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import HandDialog from '@/components/hearts/hand-dialog'
import RulesDialog from '@/components/hearts/rules-dialog'
import { ordinal, playerColor, rankByLowestTotal } from '@/lib/player-colors'
import { plural } from '@/lib/seats'
import {
	addPlayer,
	deletePlayer,
	getWinners,
	isTiedAtTarget,
	MAX_PLAYERS,
	MIN_PLAYERS,
	useHeartsStore,
	type HeartsGame,
	playAgain,
	summarizeGame,
} from '@/stores/hearts-store'
import { MoonIcon } from 'lucide-react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

/** The house rules this game is using, as chips under the title. */
const RuleChips = ({ game }: { game: HeartsGame }) => (
	<ul className="flex flex-wrap gap-2 text-sm font-extrabold" aria-label="House rules">
		<li className="rounded-full border-2 border-ink bg-card px-2.5 py-0.5">
			Moon: {game.moonRule === 'others-add' ? 'everyone else +26' : 'shooter −26'}
		</li>
		{game.jackOfDiamonds && (
			<li className="rounded-full border-2 border-ink bg-card px-2.5 py-0.5">
				Jack of diamonds −10
			</li>
		)}
	</ul>
)

const HeartsDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useHeartsStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/hearts" />

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const isTied = isTiedAtTarget(game)
	const winnerIds = new Set(winners.map((p) => p.id))
	const handNumbers = Array.from({ length: game.hands }, (_, idx) => idx + 1)
	const standings = rankByLowestTotal(game.players)
	const busted = game.players.filter((p) => p.total >= game.targetScore)
	const needed = MIN_PLAYERS - game.players.length

	return (
		<section className="space-y-6">
			<BackLink to="/hearts" />

			<div className="space-y-3">
				<div className="flex flex-wrap items-end justify-between gap-3">
					<h1 className="text-5xl">Hearts</h1>
					<div className="flex items-center gap-2">
						<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
							{game.hands === 0
								? 'Not started'
								: isOver
									? 'Final'
									: `Hand ${game.hands}`}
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
								{winners[0].name} wins!
							</p>
							<p className="mt-1 text-lg font-extrabold">
								Lowest score, {winners[0].total} points over{' '}
								{plural(game.hands, 'hand')}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/hearts"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and house rules, fresh scores."
					/>
				</div>
			)}

			{isTied && (
				<div role="status" className="pop rounded-3xl bg-sun p-4 font-extrabold">
					<p className="font-heading text-2xl leading-none tracking-wide">
						Tied for the lowest!
					</p>
					<p className="mt-1">
						{busted[0].name} reached {game.targetScore}. Play another hand to break the
						tie.
					</p>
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
							const lastScore = player.scores[player.scores.length - 1]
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
													game.hands === 0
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
												? 'No hands yet'
												: toGo > 0
													? `${toGo} to ${game.targetScore}`
													: `Over ${game.targetScore}`}
										</span>
										{game.hands > 0 && (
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
								<HandDialog game={game} className="w-full sm:flex-1" />
								{/* Low score wins, so nobody can join after skipping hands. */}
								{game.hands === 0 && game.players.length < MAX_PLAYERS && (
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
									Hearts needs {plural(needed, 'more player')} to deal.
								</p>
							)}
						</div>
					)}

					{game.hands > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Hand by hand</h2>
								<p className="text-sm font-bold text-muted-foreground">
									Tap a hand to fix or delete it.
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
											{handNumbers.map((hand) => (
												<th
													key={`hand-${hand}`}
													scope="col"
													className="px-3 py-2 text-right font-black whitespace-nowrap"
												>
													<HandDialog game={game} hand={hand} />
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
										{game.players.map((player) => (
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
												{handNumbers.map((hand) => (
													<td
														key={`hand-${hand}`}
														className="px-3 py-2 text-right font-bold tabular-nums whitespace-nowrap"
													>
														{game.moons[hand - 1] === player.id && (
															<MoonIcon
																className="mr-1 inline size-3.5 align-[-2px]"
																strokeWidth={2.5}
																aria-label="Shot the moon"
															/>
														)}
														{player.scores[hand - 1]}
													</td>
												))}
												<td className="sticky right-0 shadow-[inset_3px_0_0_var(--ink)] bg-card px-3 py-2 text-right font-heading text-xl tabular-nums">
													{player.total}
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

export default HeartsDetails
