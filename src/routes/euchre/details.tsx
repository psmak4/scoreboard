import BackLink from '@/components/game/back-link'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import GameNotFound from '@/components/game/game-not-found'
import { TrophyIcon } from '@/components/game/icons'
import TeamsDialog from '@/components/game/teams-dialog'
import HandDialog from '@/components/euchre/hand-dialog'
import RulesDialog from '@/components/euchre/rules-dialog'
import { Button } from '@/components/ui/button'
import { playerColor } from '@/lib/player-colors'
import { partnersLabel } from '@/lib/teams'
import { cn } from '@/lib/utils'
import {
	addHand,
	deleteHand,
	getStandings,
	getWinner,
	handPoints,
	nextDealer,
	OUTCOME_LABELS,
	OUTCOMES,
	passDeal,
	scoreGame,
	updateTeams,
	useEuchreStore,
	type EuchreGame,
	type EuchreHand,
	playAgain,
	summarizeGame,
} from '@/stores/euchre-store'
import { RotateCcwIcon, Undo2Icon } from 'lucide-react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const formatDelta = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '–')

/** Above this target, the standings show a bar instead of one pip per point. */
const MAX_PIPS = 15

/** One pip per point toward the target, like the five and six cards on a real table. */
const TargetMeter = ({ total, target }: { total: number; target: number }) => {
	const label = `${Math.max(0, total)} of ${target} points`
	if (target > MAX_PIPS) {
		const pct = Math.min(100, Math.max(0, (total / target) * 100))
		return (
			<span
				role="img"
				aria-label={label}
				className="block h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-card"
			>
				<span className="block h-full bg-foreground" style={{ width: `${pct}%` }} />
			</span>
		)
	}
	return (
		<span role="img" aria-label={label} className="flex flex-wrap gap-1">
			{Array.from({ length: target }, (_, i) => (
				<span
					key={i}
					className={cn(
						'size-2.5 rounded-full border-2 border-ink',
						i < total ? 'bg-foreground' : 'bg-card',
					)}
				/>
			))}
		</span>
	)
}

/** What a logged hand says in the hand-by-hand table: "Made it", "Euchred"... */
const handLabel = (game: EuchreGame, hand: EuchreHand) =>
	hand.outcome === 'points'
		? { team: null, text: 'Typed in' }
		: { team: game.teams[hand.caller], text: OUTCOME_LABELS[hand.outcome] }

/**
 * One tap per hand: under the team that called trump, tap how it went. The
 * points go to whoever earned them (a euchre scores for the other team).
 */
const QuickLog = ({ game }: { game: EuchreGame }) => {
	const handCount = game.hands.length
	const dealer = nextDealer(game)

	return (
		<div className="pop space-y-3 rounded-3xl bg-card p-3 sm:p-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h2 className="text-2xl leading-none">Hand {handCount + 1}</h2>
					<p className="mt-1 text-sm font-bold text-muted-foreground">
						Under the team that called trump, tap how it went.
					</p>
				</div>
				{dealer && (
					<div className="flex items-center gap-1.5">
						<span
							className="rounded-full border-2 border-ink px-2.5 py-0.5 text-sm font-black"
							style={{ background: playerColor(game.teams[dealer.team].colorIndex) }}
						>
							{dealer.name} deals
						</span>
						<Button
							variant="outline"
							size="icon-xs"
							aria-label="Pass the deal to the next player"
							onClick={() => passDeal(game.id)}
						>
							<RotateCcwIcon className="-scale-x-100" />
						</Button>
					</div>
				)}
			</div>

			<div className="grid grid-cols-2 gap-2 sm:gap-3">
				{game.teams.map((team, t) => {
					const caller = t as 0 | 1
					return (
						<div
							key={team.id}
							role="group"
							aria-label={`${team.name} called trump`}
							className="grid content-start gap-2 rounded-2xl border-3 border-ink p-2"
							style={{
								background: `color-mix(in oklab, ${playerColor(team.colorIndex)} 30%, var(--card))`,
							}}
						>
							<span className="flex min-w-0 items-center gap-1.5 px-1 font-black">
								<span
									aria-hidden="true"
									className="size-3.5 shrink-0 rounded-full border-2 border-ink"
									style={{ background: playerColor(team.colorIndex) }}
								/>
								<span className="truncate">{team.name} called</span>
							</span>
							{OUTCOMES.map((outcome) => {
								const points = handPoints({ caller, outcome }, game.scoring)
								const toOthers = outcome === 'euchred'
								return (
									<button
										key={outcome}
										type="button"
										onClick={() => addHand({ caller, outcome }, game.id)}
										className={cn(
											'flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl border-3 border-ink px-2.5 py-1.5 text-left font-extrabold shadow-[3px_3px_0_var(--ink)] transition-[transform,box-shadow] duration-100 outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)]',
											toOthers ? 'bg-card' : 'bg-sun',
										)}
									>
										<span className="min-w-0 leading-tight">
											{OUTCOME_LABELS[outcome]}
											{toOthers && (
												<span className="block truncate text-xs font-bold">
													to {game.teams[1 - caller].name}
												</span>
											)}
										</span>
										<span className="font-heading text-xl tabular-nums">
											+{toOthers ? points[1 - caller] : points[caller]}
										</span>
									</button>
								)
							})}
						</div>
					)
				})}
			</div>

			<div className="flex flex-wrap gap-2">
				<HandDialog game={game} className="flex-1" />
				{handCount > 0 && (
					<Button
						variant="outline"
						className="flex-1"
						onClick={() => deleteHand(handCount, game.id)}
					>
						<Undo2Icon />
						Undo hand {handCount}
					</Button>
				)}
			</div>
		</div>
	)
}

const EuchreDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useEuchreStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/euchre" />

	const winner = getWinner(game)
	const isOver = winner !== null
	const standings = getStandings(game)
	const results = scoreGame(game)
	const handCount = game.hands.length
	const [first, second] = standings
	const leaderId =
		handCount === 0 || first.total === second.total
			? null
			: first.total > second.total
				? first.team.id
				: second.team.id
	const loser = standings.find((s) => s.team.id !== winner?.id)
	const saveTeams = (names: Parameters<typeof updateTeams>[0]) => updateTeams(names, game.id)
	const { made, march, loner, euchred } = game.scoring

	return (
		<section className="space-y-6">
			<BackLink to="/euchre" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Euchre</h1>
				<div className="flex flex-wrap items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{handCount === 0
							? 'Not started'
							: isOver
								? 'Final'
								: `${handCount} ${handCount === 1 ? 'hand' : 'hands'} played`}
					</span>
					<TeamsDialog teams={game.teams} onSave={saveTeams} />
					<RulesDialog game={game} />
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
								{winner.name} wins!
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{standings.find((s) => s.team.id === winner.id)?.total} to{' '}
								{loser?.total} after {handCount}{' '}
								{handCount === 1 ? 'hand' : 'hands'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/euchre"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same teams and scoring, fresh scores."
					/>
				</div>
			)}

			<ul className="grid grid-cols-2 gap-3 sm:gap-4" aria-label="Standings">
				{standings.map(({ team, total, lastPoints }) => {
					const partners = partnersLabel(team)
					const isWinner = winner?.id === team.id
					return (
						<li
							key={team.id}
							className="pop relative flex min-w-0 flex-col gap-1 rounded-2xl p-3 sm:p-4"
							style={{ background: playerColor(team.colorIndex) }}
						>
							<span className="truncate text-lg font-black">{team.name}</span>
							<span className="truncate text-sm font-bold">
								{partners || 'Partners not named'}
							</span>
							<span
								key={total}
								className="animate-score-pop inline-block origin-left font-heading text-5xl leading-tight tabular-nums"
							>
								{total}
							</span>
							<TargetMeter total={total} target={game.targetScore} />
							<span className="inline-flex items-center gap-0.5 text-sm font-extrabold">
								{isWinner && <TrophyIcon className="size-4" />}
								{lastPoints === undefined
									? 'No hands yet'
									: `Last hand ${formatDelta(lastPoints)}`}
							</span>
							{leaderId === team.id && !isOver && (
								<span className="absolute -top-3 right-3 rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-xs font-black">
									Leading
								</span>
							)}
						</li>
					)
				})}
			</ul>

			{!isOver && <QuickLog game={game} />}

			{!isOver && handCount === 0 && (
				<TeamsDialog teams={game.teams} onSave={saveTeams} prominent />
			)}

			<p className="text-sm font-bold text-muted-foreground">
				Playing to {game.targetScore}. Making it scores {made}, a march {march}, a loner
				march {loner}, and a euchre gives the other team {euchred}.
			</p>

			{handCount > 0 && (
				<div className="space-y-3">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 className="text-2xl">Hand by hand</h2>
						<p className="text-sm font-bold text-muted-foreground">
							Tap a hand number to fix or delete it.
						</p>
					</div>
					<div className="pop overflow-x-auto rounded-2xl bg-card">
						<table className="w-full border-collapse text-base">
							<thead>
								<tr className="border-b-3 border-ink bg-background">
									<th
										scope="col"
										className="px-2 py-2 sm:px-3 text-left font-black"
									>
										Hand
									</th>
									<th
										scope="col"
										className="px-2 py-2 sm:px-3 text-left font-black"
									>
										Called
									</th>
									{game.teams.map((team) => (
										<th
											key={team.id}
											scope="col"
											className="border-l-3 border-ink px-2 py-2 sm:px-3 text-right font-black whitespace-nowrap"
										>
											<span className="inline-flex max-w-24 sm:max-w-40 items-center gap-1.5">
												<span
													aria-hidden="true"
													className="size-3.5 shrink-0 rounded-full border-2 border-ink"
													style={{
														background: playerColor(team.colorIndex),
													}}
												/>
												<span className="truncate">{team.name}</span>
											</span>
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{game.hands.map((hand, h) => {
									const { team, text } = handLabel(game, hand)
									return (
										<tr
											key={h}
											className="border-b-2 border-foreground/15 last:border-0"
										>
											<th scope="row" className="px-2 py-2 sm:px-3 text-left">
												<HandDialog game={game} hand={h + 1} />
											</th>
											<td className="px-2 py-2 sm:px-3 font-bold">
												<span className="flex items-center gap-1.5">
													{team && (
														<span
															aria-hidden="true"
															className="size-3 shrink-0 rounded-full border-2 border-ink"
															style={{
																background: playerColor(
																	team.colorIndex,
																),
															}}
														/>
													)}
													<span className="leading-tight">
														{team && (
															<span className="sr-only">
																{team.name}:{' '}
															</span>
														)}
														{text}
													</span>
												</span>
											</td>
											{game.teams.map((t, i) => (
												<td
													key={t.id}
													className="border-l-3 border-ink px-2 py-2 sm:px-3 text-right whitespace-nowrap"
												>
													<span
														className={cn(
															'mr-2 text-sm font-extrabold tabular-nums',
															results[h].points[i] === 0
																? 'text-muted-foreground'
																: results[h].points[i] < 0 &&
																		'text-destructive',
														)}
													>
														{formatDelta(results[h].points[i])}
													</span>
													<span className="font-heading text-xl tabular-nums">
														{results[h].totals[i]}
													</span>
												</td>
											))}
										</tr>
									)
								})}
							</tbody>
						</table>
					</div>
				</div>
			)}
		</section>
	)
}

export default EuchreDetails
