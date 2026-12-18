import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import RoundDialog from '@/components/five-crowns/round-dialog'
import RoundsDialog from '@/components/five-crowns/rounds-dialog'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor, rankByLowestTotal } from '@/lib/player-colors'
import {
	MAX_PLAYERS,
	addPlayer,
	cardsForRound,
	currentRound,
	dealOrder,
	deletePlayer,
	getWinners,
	rankLabel,
	roundCount,
	useFiveCrownsStore,
	wildName,
	type FiveCrownsGame,
	playAgain,
	summarizeGame,
} from '@/stores/five-crowns-store'
import { useParams } from 'react-router'

type Params = {
	id: string
}

/** One chip per round, 3 to K: scored rounds filled in and this round's wild highlighted. */
const TheDeal = ({ game }: { game: FiveCrownsGame }) => (
	<div className="pop flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3">
		<span className="shrink-0 text-sm font-extrabold">The deal</span>
		<ol className="flex flex-1 flex-wrap gap-1.5" aria-label="Rounds">
			{dealOrder(game).map((cards, idx) => {
				const round = idx + 1
				const played = round <= game.roundsPlayed
				const isNext = round === game.roundsPlayed + 1
				return (
					<li
						key={round}
						aria-label={`Round ${round}, ${wildName(cards)} wild${played ? ', scored' : isNext ? ', up next' : ''}`}
						className={cn(
							'grid h-8 w-7 place-items-center rounded-md border-2 border-ink text-xs font-black tabular-nums',
							played
								? 'bg-mint'
								: isNext
									? 'bg-sun'
									: 'bg-background text-foreground/60',
						)}
					>
						{rankLabel(cards)}
					</li>
				)
			})}
		</ol>
	</div>
)

/** This round's deal, big: how many cards and which rank is wild. */
const ThisRound = ({ game, round }: { game: FiveCrownsGame; round: number }) => {
	const cards = cardsForRound(game, round)
	return (
		<div
			className="pop flex items-center gap-4 rounded-2xl bg-sun px-4 py-3"
			aria-live="polite"
		>
			<span
				aria-hidden="true"
				className="grid h-16 w-12 shrink-0 place-items-center rounded-lg border-3 border-ink bg-card font-heading text-3xl"
			>
				{rankLabel(cards)}
			</span>
			<div className="min-w-0">
				<p className="text-sm font-extrabold">
					Round {round} of {roundCount(game)}
				</p>
				<p className="font-heading text-3xl leading-tight tracking-wide">
					{wildName(cards)} wild
				</p>
				<p className="text-sm font-bold">
					Deal {cards} cards each. Jokers are always wild.
				</p>
			</div>
		</div>
	)
}

const FiveCrownsDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useFiveCrownsStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/five-crowns" />

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerIds = new Set(winners.map((p) => p.id))
	const round = currentRound(game)
	const roundNumbers = Array.from({ length: game.roundsPlayed }, (_, idx) => idx + 1)
	const standings = rankByLowestTotal(game.players)
	const rounds = roundCount(game)
	const roundsLabel = `${game.roundsPlayed} ${game.roundsPlayed === 1 ? 'round' : 'rounds'}`

	return (
		<section className="space-y-6">
			<BackLink to="/five-crowns" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Five Crowns</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{game.roundsPlayed === 0
							? 'Not started'
							: isOver
								? 'Final'
								: `${game.roundsPlayed} of ${rounds} played`}
					</span>
					<RoundsDialog game={game} />
				</div>
			</div>

			{isOver && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-sun p-5 shadow-[6px_6px_0_var(--ink)]"
					>
						<span className="grid size-16 shrink-0 place-items-center rounded-2xl border-3 border-ink bg-card">
							<TrophyIcon className="size-9" />
						</span>
						<div>
							<p className="font-heading text-3xl leading-none tracking-wide sm:text-4xl">
								{winners.length === 1
									? `${winners[0].name} wins!`
									: `${joinNames(winners.map((p) => p.name))} tie!`}
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{winners[0].total} points over {roundsLabel}
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/five-crowns"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and rounds, fresh scores."
					/>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone at the table (up to {MAX_PLAYERS}) before the first deal.
						Lowest score wins.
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

					{round !== null && <ThisRound game={game} round={round} />}

					<TheDeal game={game} />

					{!isOver && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<RoundDialog game={game} className="w-full sm:flex-1" />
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
									Tap a round's wild card to fix it.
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
											{roundNumbers.map((r) => (
												<th
													key={`round-${r}`}
													scope="col"
													className="px-3 py-2 text-right font-black whitespace-nowrap"
												>
													<RoundDialog game={game} round={r} />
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
												{roundNumbers.map((r) => {
													const score = player.scores[r - 1]
													return (
														<td
															key={`round-${r}`}
															className={cn(
																'px-3 py-2 text-right font-bold tabular-nums',
																score === 0 && 'font-black',
															)}
														>
															{score}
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

export default FiveCrownsDetails
