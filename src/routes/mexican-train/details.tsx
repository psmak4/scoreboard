import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import { EngineDouble } from '@/components/mexican-train/domino'
import { AddRoundDialog, EditRoundDialog } from '@/components/mexican-train/round-dialogs'
import SetupDialog from '@/components/mexican-train/setup-dialog'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor, rankByLowestTotal } from '@/lib/player-colors'
import {
	MAX_PLAYERS,
	addPlayer,
	deletePlayer,
	doubleName,
	engineDouble,
	getWinners,
	useMexicanTrainStore,
	type MexicanTrainGame,
	playAgain,
	summarizeGame,
} from '@/stores/mexican-train-store'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** One tile per round, labelled with its engine double: played ones filled, the next highlighted. */
const Rounds = ({ game }: { game: MexicanTrainGame }) => (
	<div className="pop flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3">
		<span className="shrink-0 text-sm font-extrabold">Engine doubles</span>
		<ol className="flex flex-1 flex-wrap gap-1.5" aria-label="Rounds">
			{Array.from({ length: game.roundCount }, (_, idx) => {
				const round = idx + 1
				const played = round <= game.roundsPlayed
				const isNext = round === game.roundsPlayed + 1
				return (
					<li
						key={round}
						aria-label={`Round ${round}, ${doubleName(engineDouble(game, round))}${played ? ', played' : isNext ? ', up next' : ''}`}
						className={cn(
							'grid h-8 w-6 place-items-center rounded-md border-2 border-ink text-xs font-black tabular-nums',
							played
								? 'bg-mint'
								: isNext
									? 'bg-sun'
									: 'bg-background text-foreground/60',
						)}
					>
						{engineDouble(game, round)}
					</li>
				)
			})}
		</ol>
	</div>
)

/** The round about to be played and the double that starts it. */
const UpNext = ({ game }: { game: MexicanTrainGame }) => {
	const round = game.roundsPlayed + 1
	const engine = engineDouble(game, round)
	return (
		<div className="pop flex items-center gap-4 rounded-2xl bg-card px-4 py-3">
			<EngineDouble value={engine} className="h-20 w-auto shrink-0 -rotate-6" />
			<div>
				<p className="text-sm font-extrabold text-muted-foreground">
					Round {round} of {game.roundCount}
				</p>
				<p className="font-heading text-3xl leading-tight">
					Start with the {doubleName(engine).toLowerCase()}
				</p>
				{game.doubleBlank === 50 && (
					<p className="text-sm font-bold">A double-blank left in a hand counts 50.</p>
				)}
			</div>
		</div>
	)
}

const MexicanTrainDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useMexicanTrainStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/mexican-train" />

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerIds = new Set(winners.map((p) => p.id))
	const roundNumbers = Array.from({ length: game.roundsPlayed }, (_, idx) => idx + 1)
	const standings = rankByLowestTotal(game.players)

	return (
		<section className="space-y-6">
			<BackLink to="/mexican-train" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Mexican Train</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{game.roundsPlayed === 0
							? `Double-${game.highestDouble} set`
							: isOver
								? 'Final'
								: `${game.roundsPlayed} of ${game.roundCount} played`}
					</span>
					<SetupDialog game={game} />
				</div>
			</div>

			{isOver && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-tomato p-5 shadow-[6px_6px_0_var(--ink)]"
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
								{plural(winners[0].total, 'pip')} over{' '}
								{plural(game.roundsPlayed, 'round')}
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/mexican-train"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and set, fresh scores."
					/>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone at the table, 2 to 8 players, before the first round. Fewest
						pips wins.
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
													game.roundsPlayed === 0
														? 'their seat'
														: `their ${plural(player.total, 'pip')}`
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
												? 'No rounds yet'
												: lastScore === 0
													? 'Went out!'
													: `Last +${lastScore}`}
										</span>
										{game.roundsPlayed > 0 && (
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

					{!isOver && <UpNext game={game} />}

					<Rounds game={game} />

					{!isOver && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<AddRoundDialog game={game} className="w-full sm:flex-1" />
							{/* Low score wins, so nobody can join after skipping rounds. */}
							{game.roundsPlayed === 0 && game.players.length < MAX_PLAYERS && (
								<AddPlayerDialog
									onAdd={(seat) => addPlayer(seat, game.id)}
									seated={game.players}
									maxPlayers={MAX_PLAYERS}
									className="h-14 sm:w-48"
								/>
							)}
						</div>
					)}

					{game.roundsPlayed > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Round by round</h2>
								<p className="text-sm font-bold text-muted-foreground">
									Tap a double to fix or delete its round.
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
												{roundNumbers.map((round) => {
													const score = player.scores[round - 1]
													return (
														<td
															key={`round-${round}`}
															className={cn(
																'px-3 py-2 text-right font-bold tabular-nums',
																score === 0 && 'bg-mint/50',
															)}
														>
															{score === 0 ? (
																<span aria-label="Went out">0</span>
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
						</div>
					)}
				</>
			)}
		</section>
	)
}

export default MexicanTrainDetails
