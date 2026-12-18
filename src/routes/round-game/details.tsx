import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import GoalDialog from '@/components/round-game/goal-dialog'
import RoundDialog from '@/components/round-game/round-dialog'
import { joinNames, ordinal, playerColor, rankByTotal } from '@/lib/player-colors'
import { GIN_BOX_BONUS, configFor, type RoundGameConfig } from '@/lib/round-games'
import {
	addPlayer,
	canAddPlayer,
	deletePlayer,
	getWinners,
	ginFinalTally,
	isTiedAtTarget,
	roundGameStore,
	scorePlayers,
	type ScoredPlayer,
	playAgain,
	summarizeGame,
} from '@/stores/round-game-store'
import { StarIcon } from 'lucide-react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const formatDelta = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0')

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`

/**
 * Gin Rummy's final tally: each player adds a box bonus per hand won, and the
 * winner adds the game bonus (doubled if the loser never scored).
 */
const GinFinal = ({ players, winner }: { players: ScoredPlayer[]; winner: ScoredPlayer }) => {
	const { rows, shutout } = ginFinalTally(players, winner.id)
	const winnerRow = rows.find((r) => r.id === winner.id)
	const loserRow = rows.find((r) => r.id !== winner.id)

	return (
		<div className="pop overflow-x-auto rounded-2xl bg-card">
			<table className="w-full border-collapse text-base">
				<caption className="px-3 pt-3 text-left font-heading text-xl tracking-wide">
					Final tally{shutout && ' · Shutout!'}
				</caption>
				<thead>
					<tr className="border-b-3 border-ink">
						<th scope="col" className="px-3 py-2 text-left font-black">
							Player
						</th>
						<th scope="col" className="px-3 py-2 text-right font-black">
							Points
						</th>
						<th scope="col" className="px-3 py-2 text-right font-black">
							Hands won ×{GIN_BOX_BONUS}
						</th>
						<th scope="col" className="px-3 py-2 text-right font-black">
							Game bonus
						</th>
						<th scope="col" className="px-3 py-2 text-right font-black">
							Final
						</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((p) => (
						<tr key={p.id} className="border-b-2 border-foreground/15 last:border-0">
							<th scope="row" className="px-3 py-2 text-left font-extrabold">
								{p.name}
							</th>
							<td className="px-3 py-2 text-right font-bold tabular-nums">
								{p.total}
							</td>
							<td className="px-3 py-2 text-right font-bold tabular-nums">
								{p.boxBonus}
							</td>
							<td className="px-3 py-2 text-right font-bold tabular-nums">
								{p.gameBonus}
							</td>
							<td className="px-3 py-2 text-right font-heading text-xl tabular-nums">
								{p.final}
							</td>
						</tr>
					))}
				</tbody>
			</table>
			{winnerRow && loserRow && (
				<p className="border-t-2 border-foreground/15 px-3 py-2 font-extrabold">
					{winner.name} wins by {winnerRow.final - loserRow.final}
				</p>
			)}
		</div>
	)
}

/** One game of Uno, Rummy, Gin Rummy, Rummikub or Skip-Bo. */
const RoundGameDetails = ({ config: base }: { config: RoundGameConfig }) => {
	const { id = '' } = useParams<Params>()
	const useStore = roundGameStore(base)
	const games = useStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo={base.path} />

	// Skip-Bo games can count hands won instead of points.
	const config = configFor(base, game.mode)
	const isHands = config.entry === 'tally'
	const wentOutLabel =
		config.entry === 'single'
			? 'won the hand'
			: config.entry === 'stockpile' || isHands
				? 'emptied their stockpile'
				: 'went out'

	const players = scorePlayers(config, game)
	const winners = getWinners(config, game)
	const isOver = winners.length > 0
	const isTied = isTiedAtTarget(config, game)
	const winnerIds = new Set(winners.map((p) => p.id))
	const played = game.rounds.length
	const roundNumbers = Array.from({ length: played }, (_, idx) => idx + 1)
	const standings = rankByTotal(players)
	const isRounds = config.goal.kind === 'rounds'
	const needMore = config.minPlayers - game.players.length

	const statusLabel =
		played === 0
			? 'Not started'
			: isOver
				? 'Final'
				: isRounds
					? `${played} of ${game.goal} played`
					: `${config.handWord.charAt(0).toUpperCase()}${config.handWord.slice(1)} ${played}`

	return (
		<section className="space-y-6">
			<BackLink to={config.path} />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">{config.name}</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{statusLabel}
					</span>
					<GoalDialog config={base} game={game} />
				</div>
			</div>

			{isOver && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl p-5 shadow-[6px_6px_0_var(--ink)]"
						style={{ background: config.color }}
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
								{isHands
									? `Won ${winners[0].total} of ${played} ${config.handWord}s`
									: `${winners[0].total} points in ${plural(played, config.handWord)}`}
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(config, game)}
						path={config.path}
						onPlayAgain={() => playAgain(config, game.id)}
					/>
				</div>
			)}

			{isOver && config.key === 'gin' && winners.length === 1 && (
				<GinFinal players={players} winner={winners[0]} />
			)}

			{isTied && (
				<div role="status" className="pop rounded-3xl bg-sun p-4 font-extrabold">
					<p className="font-heading text-2xl leading-none tracking-wide">
						Tied for the lead!
					</p>
					<p className="mt-1">Play another {config.handWord} to break the tie.</p>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						{config.maxPlayers === 2
							? `${config.name} is for two players. Add both, then deal.`
							: `Add everyone at the table (${config.minPlayers} to ${config.maxPlayers} players), then deal.`}
					</p>
					<AddPlayerDialog
						onAdd={(seat) => addPlayer(config, seat, game.id)}
						seated={game.players}
						maxPlayers={config.maxPlayers}
					/>
				</div>
			) : (
				<>
					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => {
							const lastScore = player.scores.at(-1)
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
													played === 0
														? 'their seat'
														: player.handsWon > 0
															? `their points and the ${plural(player.handsWon, config.handWord)} they won`
															: 'their points'
												}
												note={
													played > 0 && config.entry === 'zero-sum'
														? `Everyone's totals are recounted without them, so what the winners took from ${player.name} goes too.`
														: undefined
												}
												onRemove={() =>
													deletePlayer(config, player.id, game.id)
												}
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
											{lastScore === undefined || lastScore === null
												? `No ${config.handWord}s yet`
												: isHands
													? isWinner
														? `${plural(player.total, config.handWord)} won`
														: `${game.goal - player.total} to go`
													: `Last ${formatDelta(lastScore)}`}
										</span>
										{played > 0 && (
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
						<div className="flex flex-col gap-3 sm:flex-row">
							<RoundDialog config={config} game={game} className="w-full sm:flex-1" />
							{canAddPlayer(config, game) && (
								<AddPlayerDialog
									onAdd={(seat) => addPlayer(config, seat, game.id)}
									seated={game.players}
									maxPlayers={config.maxPlayers}
									className="h-14 sm:w-48"
								/>
							)}
						</div>
					)}
					{needMore > 0 && (
						<p className="font-bold text-muted-foreground">
							Add {needMore} more {needMore === 1 ? 'player' : 'players'} to start
							scoring.
						</p>
					)}

					{played > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">
									{config.handWord.charAt(0).toUpperCase()}
									{config.handWord.slice(1)} by {config.handWord}
								</h2>
								<p className="text-sm font-bold text-muted-foreground">
									<StarIcon className="inline size-4 fill-sun align-[-2px]" />{' '}
									{wentOutLabel} · tap a {config.handWord} to fix or delete it.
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
													<RoundDialog
														config={config}
														game={game}
														round={round}
													/>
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
													const entry = game.rounds[round - 1]
													const score = player.scores[round - 1]
													const wentOut = entry.winnerId === player.id
													return (
														<td
															key={`round-${round}`}
															className="px-3 py-2 text-right font-bold whitespace-nowrap tabular-nums"
														>
															{score === null ? (
																<span
																	className="text-muted-foreground"
																	title="Not in this hand"
																>
																	–
																</span>
															) : (
																<span className="inline-flex items-center gap-1">
																	{wentOut && (
																		<StarIcon
																			className="size-3.5 fill-sun"
																			aria-label={
																				wentOutLabel
																					.charAt(0)
																					.toUpperCase() +
																				wentOutLabel.slice(
																					1,
																				)
																			}
																		/>
																	)}
																	{score}
																	{wentOut && entry.doubled && (
																		<span
																			className="text-xs font-black"
																			title="Went rummy: doubled"
																		>
																			×2
																		</span>
																	)}
																</span>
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
						</div>
					)}
				</>
			)}
		</section>
	)
}

export default RoundGameDetails
