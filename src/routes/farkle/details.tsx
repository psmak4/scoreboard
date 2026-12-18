import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useParams } from 'react-router'
import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import EditTurnDialog from '@/components/farkle/edit-turn-dialog'
import RulesDialog from '@/components/farkle/rules-dialog'
import TurnPanel from '@/components/farkle/turn-panel'
import { joinNames, ordinal, playerColor, rankByTotal } from '@/lib/player-colors'
import {
	addPlayer,
	deletePlayer,
	nextPlayer,
	tallyGame,
	useFarkleStore,
	type FarkleGame,
	type FarkleTally,
	type TurnResult,
	playAgain,
	summarizeGame,
} from '@/stores/farkle-store'

const fmt = (n: number) => n.toLocaleString('en-US')

/** Each player's marker on a track from 0 to the target score. */
const RaceTrack = ({ game, tally }: { game: FarkleGame; tally: FarkleTally }) => (
	<div className="pop flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
		<span className="shrink-0 text-sm font-extrabold">Race to {fmt(game.targetScore)}</span>
		<div className="relative h-4 flex-1 rounded-full border-2 border-ink bg-background">
			{game.players.map((player) => {
				const total = tally.byPlayer.get(player.id)!.total
				const pct = Math.min(100, Math.max(0, (total / game.targetScore) * 100))
				return (
					<span
						key={player.id}
						title={`${player.name}: ${fmt(total)}`}
						className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink transition-[left] duration-700 ease-out"
						style={{ left: `${pct}%`, background: playerColor(player.colorIndex) }}
					/>
				)
			})}
		</div>
	</div>
)

/** The turn table's scroller, kept scrolled to the newest turns as they come in. */
const NewestTurnsScroller = ({ turns, children }: { turns: number; children: ReactNode }) => {
	const ref = useRef<HTMLDivElement>(null)
	useLayoutEffect(() => {
		const el = ref.current
		if (el) el.scrollLeft = el.scrollWidth
	}, [turns])
	return (
		<div ref={ref} className="pop overflow-x-auto rounded-2xl bg-card">
			{children}
		</div>
	)
}

/** What a player's card says under their total. */
const lastTurnNote = (
	game: FarkleGame,
	tally: FarkleTally,
	playerId: string,
	last?: TurnResult,
) => {
	const mine = tally.byPlayer.get(playerId)!
	if (!last) return 'No turns yet'
	if (last.penalty > 0) return `Farkled ×3, −${fmt(last.penalty)}`
	if (last.points === 0) {
		return mine.streak > 1 ? `${mine.streak} Farkles in a row` : 'Farkled'
	}
	if (game.minToBoard > 0 && !mine.onBoard) return 'Not on the board'
	return `Last +${fmt(last.points)}`
}

const FarkleDetails = () => {
	const { id = '' } = useParams<{ id: string }>()
	const games = useFarkleStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/farkle" />

	const tally = tallyGame(game)
	const up = nextPlayer(game, tally)
	const winnerIds = new Set(tally.winners.map((p) => p.id))
	const players = game.players.map((p) => ({ ...p, total: tally.byPlayer.get(p.id)!.total }))
	const standings = rankByTotal(players)
	const turnsByPlayer = new Map(game.players.map((p) => [p.id, [] as TurnResult[]]))
	for (const turn of tally.turns) turnsByPlayer.get(turn.playerId)?.push(turn)
	const rounds = Math.max(0, ...[...turnsByPlayer.values()].map((t) => t.length))
	const roundNumbers = Array.from({ length: rounds }, (_, i) => i + 1)
	const best = tally.winners[0] ? tally.byPlayer.get(tally.winners[0].id)!.total : 0

	return (
		<section className="space-y-6">
			<BackLink to="/farkle" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Farkle</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{game.turns.length === 0
							? 'Not started'
							: tally.triggeredBy && !tally.isOver
								? 'Final round'
								: `Round ${rounds}`}
					</span>
					<RulesDialog game={game} />
				</div>
			</div>

			{tally.isOver && (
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
								{tally.winners.length === 1
									? `${tally.winners[0].name} wins!`
									: `${joinNames(tally.winners.map((p) => p.name))} share it!`}
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{fmt(best)} points after the final round
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/farkle"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and house rules, fresh scores."
					/>
				</div>
			)}

			{tally.triggeredBy && !tally.isOver && (
				<div role="status" className="pop rounded-3xl bg-sun p-4 font-extrabold">
					<p className="font-heading text-2xl leading-none tracking-wide">Final round!</p>
					<p className="mt-1">
						{tally.triggeredBy.name} reached {fmt(game.targetScore)}.{' '}
						{joinNames(tally.finalTurnsLeft.map((p) => p.name))}{' '}
						{tally.finalTurnsLeft.length === 1 ? 'gets' : 'each get'} one last turn to
						beat {fmt(tally.byPlayer.get(tally.triggeredBy.id)!.total)}.
					</p>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's rolling?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone in turn order, then score the first roll.
					</p>
					<AddPlayerDialog
						onAdd={(seat) => addPlayer(seat, game.id)}
						seated={game.players}
					/>
				</div>
			) : (
				<>
					{up && <TurnPanel key={game.turns.length} game={game} tally={tally} up={up} />}

					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => {
							const turns = turnsByPlayer.get(player.id) ?? []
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
										{!tally.isOver && (
											<RemovePlayerDialog
												name={player.name}
												losing={`their ${fmt(player.total)} points`}
												onRemove={() => deletePlayer(player.id, game.id)}
											/>
										)}
									</div>
									<span
										key={player.total}
										className="animate-score-pop inline-block origin-left font-heading text-4xl leading-tight tabular-nums sm:text-5xl"
									>
										{fmt(player.total)}
									</span>
									<div className="flex items-center justify-between gap-2 text-sm font-extrabold">
										<span className="truncate">
											{lastTurnNote(game, tally, player.id, turns.at(-1))}
										</span>
										{game.turns.length > 0 && (
											<span className="inline-flex items-center gap-0.5">
												{winnerIds.has(player.id) && (
													<TrophyIcon className="size-4" />
												)}
												{ordinal(rank)}
											</span>
										)}
									</div>
								</li>
							)
						})}
					</ul>

					{game.turns.length > 0 && <RaceTrack game={game} tally={tally} />}

					{!tally.triggeredBy && (
						<AddPlayerDialog
							onAdd={(seat) => addPlayer(seat, game.id)}
							seated={game.players}
							className="w-full sm:w-48"
						/>
					)}

					{rounds > 0 && (
						<div className="space-y-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 className="text-2xl">Turn by turn</h2>
								<p className="text-sm font-bold text-muted-foreground">
									F is a Farkle. Tap a turn to fix or delete it.
								</p>
							</div>
							<NewestTurnsScroller turns={game.turns.length}>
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
													key={round}
													scope="col"
													className="px-3 py-2 text-right font-black whitespace-nowrap"
												>
													{round}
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
										{game.players.map((player) => {
											const turns = turnsByPlayer.get(player.id) ?? []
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
													{roundNumbers.map((round) => {
														const turn = turns[round - 1]
														return (
															<td
																key={round}
																className="px-1.5 py-1.5 text-right"
															>
																{turn ? (
																	<EditTurnDialog
																		gameId={game.id}
																		playerName={player.name}
																		turn={turn}
																	/>
																) : (
																	<span className="px-1.5 font-bold text-muted-foreground">
																		–
																	</span>
																)}
															</td>
														)
													})}
													<td className="sticky right-0 bg-card px-3 py-2 text-right font-heading text-xl tabular-nums shadow-[inset_3px_0_0_var(--ink)]">
														{fmt(tally.byPlayer.get(player.id)!.total)}
													</td>
												</tr>
											)
										})}
									</tbody>
								</table>
							</NewestTurnsScroller>
						</div>
					)}
				</>
			)}
		</section>
	)
}

export default FarkleDetails
