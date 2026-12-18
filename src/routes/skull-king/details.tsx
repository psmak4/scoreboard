import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import BidsDialog from '@/components/skull-king/bids-dialog'
import RoundDialog from '@/components/skull-king/round-dialog'
import RulesDialog from '@/components/skull-king/rules-dialog'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor } from '@/lib/player-colors'
import {
	MAX_PLAYERS,
	MIN_PLAYERS,
	SCORINGS,
	addPlayer,
	cardsForRound,
	currentRound,
	dealOrder,
	deletePlayer,
	getWinners,
	hasBonus,
	pendingBids,
	playAgain,
	playerTotal,
	roundCount,
	roundScores,
	summarizeGame,
	useSkullKingStore,
	type SkullKingGame,
} from '@/stores/skull-king-store'
import { BombIcon } from 'lucide-react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
const cardsLabel = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`

/** One chip per round with its card count: scored rounds filled in, this round highlighted. */
const TheDeal = ({ game }: { game: SkullKingGame }) => (
	<div className="pop flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3">
		<span className="shrink-0 text-sm font-extrabold">The deal</span>
		<ol className="flex flex-1 flex-wrap gap-1.5" aria-label="Rounds">
			{dealOrder(game).map((cards, idx) => {
				const round = idx + 1
				const played = round <= game.dealt.length
				const isNext = round === game.dealt.length + 1
				return (
					<li
						key={round}
						aria-label={`Round ${round}, ${cardsLabel(cards)}${played ? ', scored' : isNext ? ', up next' : ''}`}
						className={cn(
							'grid h-8 w-7 place-items-center rounded-md border-2 border-ink text-xs font-black tabular-nums',
							played
								? 'bg-mint'
								: isNext
									? 'bg-sun'
									: 'bg-background text-foreground/60',
						)}
					>
						{cards}
					</li>
				)
			})}
		</ol>
	</div>
)

/** This round, big: how many cards to deal and the bids so far. */
const ThisRound = ({ game, round }: { game: SkullKingGame; round: number }) => {
	const cards = cardsForRound(game, round)
	const bids = pendingBids(game)
	const totalBid = bids?.reduce<number>((sum, b) => sum + (b ?? 0), 0) ?? 0
	return (
		<div
			className="pop flex items-center gap-4 rounded-2xl bg-sun px-4 py-3"
			aria-live="polite"
		>
			<span
				aria-hidden="true"
				className="grid h-16 w-12 shrink-0 place-items-center rounded-lg border-3 border-ink bg-card font-heading text-3xl text-foreground"
			>
				{cards}
			</span>
			<div className="min-w-0">
				<p className="text-sm font-extrabold">
					Round {round} of {roundCount(game)}
				</p>
				<p className="font-heading text-3xl leading-tight tracking-wide">
					Deal {cardsLabel(cards)}
				</p>
				<p className="text-sm font-bold">
					{bids
						? `${totalBid} bid for ${cards} ${cards === 1 ? 'trick' : 'tricks'}. Play it out, then score it.`
						: 'Bid on the count of three: yo-ho-ho!'}
				</p>
			</div>
		</div>
	)
}

const SkullKingDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useSkullKingStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/skull-king" />

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerIds = new Set(winners.map((p) => p.id))
	const round = currentRound(game)
	const played = game.dealt.length
	const roundNumbers = Array.from({ length: played }, (_, idx) => idx + 1)
	const rounds = roundCount(game)
	const bids = pendingBids(game)
	const totals = new Map(game.players.map((p) => [p.id, playerTotal(game, p)]))
	const scores = new Map(game.players.map((p) => [p.id, roundScores(game, p)]))
	const standings = [...game.players]
		.sort((a, b) => totals.get(b.id)! - totals.get(a.id)!)
		.map((player) => ({
			player,
			rank: 1 + game.players.filter((p) => totals.get(p.id)! > totals.get(player.id)!).length,
		}))
	const roundsLabel = `${played} ${played === 1 ? 'round' : 'rounds'}`

	return (
		<section className="space-y-6">
			<BackLink to="/skull-king" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Skull King</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{played === 0
							? 'Not started'
							: isOver
								? 'Final'
								: `${played} of ${rounds} played`}
					</span>
					<RulesDialog game={game} />
				</div>
			</div>

			{game.scoring === 'rascal' && (
				<p className="-mt-3 text-sm font-bold text-muted-foreground">
					{SCORINGS.rascal.label}’s scoring{game.cannonball && ' with cannonballs'}
					{game.expansion && ' · Loot, Kraken and White Whale in'}
				</p>
			)}
			{game.scoring !== 'rascal' && game.expansion && (
				<p className="-mt-3 text-sm font-bold text-muted-foreground">
					Loot, Kraken and White Whale in
				</p>
			)}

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
								{totals.get(winners[0].id)} points over {roundsLabel}
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/skull-king"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same crew and rules, fresh scores."
					/>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who’s aboard?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add the whole crew ({MIN_PLAYERS} to {MAX_PLAYERS}) before the first deal.
						Highest score wins.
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
							const total = totals.get(player.id)!
							const playerScores = scores.get(player.id)!
							const last = playerScores[playerScores.length - 1]
							const lastEntry = player.rounds[player.rounds.length - 1]
							const bid = bids?.[game.players.indexOf(player)]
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
													played === 0
														? 'their seat'
														: `their ${total} points`
												}
												onRemove={() => deletePlayer(player.id, game.id)}
											/>
										)}
									</div>
									<span
										key={total}
										className="animate-score-pop inline-block origin-left font-heading text-5xl leading-tight tabular-nums"
									>
										{total}
									</span>
									<div className="flex items-center justify-between gap-2 text-sm font-extrabold">
										<span>
											{bid !== undefined
												? `Bid ${bid}`
												: last === undefined
													? 'No rounds yet'
													: lastEntry.bid === lastEntry.tricks
														? `Made it! ${signed(last)}`
														: `Last ${signed(last)}`}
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

					{round !== null && <ThisRound game={game} round={round} />}

					<TheDeal game={game} />

					{!isOver && round !== null && (
						<div className="flex flex-col gap-3 sm:flex-row">
							<BidsDialog game={game} round={round} className="sm:w-48" />
							<RoundDialog game={game} className="w-full sm:flex-1" />
							{played === 0 && game.players.length < MAX_PLAYERS && (
								<AddPlayerDialog
									onAdd={(seat) => addPlayer(seat, game.id)}
									seated={game.players}
									maxPlayers={MAX_PLAYERS}
									className="h-14 sm:w-48"
								/>
							)}
						</div>
					)}
					{game.players.length < MIN_PLAYERS && (
						<p className="-mt-3 text-sm font-bold text-muted-foreground">
							Skull King needs at least {MIN_PLAYERS} players. Two play with
							Graybeard, a ghost hand that takes tricks too.
						</p>
					)}

					{played > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Round by round</h2>
								<p className="text-sm font-bold text-muted-foreground">
									Bid / won under each score. Tap a round to fix it.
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
												className="sticky right-0 bg-background px-3 py-2 text-right font-black shadow-[inset_3px_0_0_var(--ink)]"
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
													const entry = player.rounds[r - 1]
													const score = scores.get(player.id)![r - 1]
													const made = entry.bid === entry.tricks
													return (
														<td
															key={`round-${r}`}
															className="px-3 py-1.5 text-right tabular-nums"
														>
															<span
																className={cn(
																	'block font-bold',
																	made && 'font-black',
																)}
															>
																{score}
																{made && hasBonus(entry.bonus) && (
																	<span
																		aria-label="with bonus"
																		className="ml-0.5"
																	>
																		★
																	</span>
																)}
															</span>
															<span className="block text-xs font-bold text-muted-foreground">
																{entry.bid}/{entry.tricks}
																{entry.cannonball && (
																	<BombIcon
																		aria-label="cannonball"
																		className="ml-0.5 inline size-3 align-[-1px]"
																		strokeWidth={3}
																	/>
																)}
															</span>
														</td>
													)
												})}
												<td className="sticky right-0 bg-card px-3 py-2 text-right font-heading text-xl tabular-nums shadow-[inset_3px_0_0_var(--ink)]">
													{totals.get(player.id)}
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

export default SkullKingDetails
