import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import HandDialog from '@/components/canasta/hand-dialog'
import SetupDialog from '@/components/canasta/setup-dialog'
import TargetScoreDialog from '@/components/game/target-score-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import { cn } from '@/lib/utils'
import { joinNames, playerColor } from '@/lib/player-colors'
import {
	breakdownNote,
	getStandings,
	getWinner,
	MELD_MINIMUMS,
	scoreGame,
	useCanastaStore,
	type CanastaSide,
	playAgain,
	summarizeGame,
	MAX_TARGET_SCORE,
	MIN_TARGET_SCORE,
	setTargetScore,
} from '@/stores/canasta-store'
import { Fragment } from 'react'
import { useParams } from 'react-router'

type Params = {
	id: string
}

const formatDelta = (n: number) =>
	n > 0
		? `+${n.toLocaleString('en-US')}`
		: n < 0
			? `−${Math.abs(n).toLocaleString('en-US')}`
			: '±0'

const formatScore = (n: number) =>
	n < 0 ? `−${Math.abs(n).toLocaleString('en-US')}` : n.toLocaleString('en-US')

/** "Ann & Bob", or nothing when neither partner has a name yet. */
const partnersLabel = (side: CanastaSide) => {
	const names = (side.partners ?? []).map((p) => p.trim()).filter(Boolean)
	return names.length === 0 ? '' : names.join(' & ')
}

const CanastaDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useCanastaStore((state) => state.games)
	const game = games.get(id)

	if (!game) return <GameNotFound backTo="/canasta" />

	const winner = getWinner(game)
	const isOver = winner !== null
	const standings = getStandings(game)
	const results = scoreGame(game)
	const handCount = game.hands.length
	const isTeams = game.format === 'partners'
	const three = game.sides.length === 3
	const best = Math.max(...standings.map((s) => s.total))
	const leaders = standings.filter((s) => s.total === best)
	const leaderId = handCount > 0 && leaders.length === 1 ? leaders[0].side.id : null
	const winnerTotal = standings.find((s) => s.side.id === winner?.id)?.total ?? 0
	const others = standings.filter((s) => s.side.id !== winner?.id)

	return (
		<section className="space-y-6">
			<BackLink to="/canasta" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Canasta</h1>
				<div className="flex flex-wrap items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{handCount === 0
							? 'Not started'
							: isOver
								? 'Final'
								: `${handCount} ${handCount === 1 ? 'hand' : 'hands'} played`}
					</span>
					<SetupDialog game={game} />
					<TargetScoreDialog
						targetScore={game.targetScore}
						min={MIN_TARGET_SCORE}
						max={MAX_TARGET_SCORE}
						step={5}
						presets={[2500, 5000, 7500, 10000]}
						description="The game ends after the hand where a side reaches this. Higher score wins."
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
								{winner.name} wins!
							</p>
							<p className="mt-1 text-lg font-extrabold">
								{formatScore(winnerTotal)} to{' '}
								{joinNames(others.map((o) => formatScore(o.total)))} after{' '}
								{handCount} {handCount === 1 ? 'hand' : 'hands'}
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/canasta"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same sides and target, fresh scores."
					/>
				</div>
			)}

			<ul
				className={cn('grid gap-3 sm:gap-4', three ? 'grid-cols-3' : 'grid-cols-2')}
				aria-label="Standings"
			>
				{standings.map(({ side, total, minimum, lastPoints }) => {
					const partners = partnersLabel(side)
					const isWinner = winner?.id === side.id
					return (
						<li
							key={side.id}
							className={cn(
								'pop relative flex min-w-0 flex-col rounded-2xl',
								three ? 'p-2.5 sm:p-4' : 'p-3 sm:p-4',
							)}
							style={{ background: playerColor(side.colorIndex) }}
						>
							<span className="truncate text-lg font-black">{side.name}</span>
							{isTeams && (
								<span className="truncate text-sm font-bold">
									{partners || 'Partners not named'}
								</span>
							)}
							<span
								key={total}
								className={cn(
									'animate-score-pop inline-block origin-left font-heading leading-tight tabular-nums',
									three ? 'text-3xl sm:text-5xl' : 'text-5xl',
								)}
							>
								{formatScore(total)}
							</span>
							<div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm font-extrabold">
								{!isOver && (
									<span
										className="rounded-full border-2 border-ink bg-card px-2 py-0.5 text-xs font-black"
										title="The points their first meld needs next hand"
									>
										Opens at {minimum}
									</span>
								)}
								<span className="inline-flex items-center gap-0.5">
									{isWinner && <TrophyIcon className="size-4" />}
									{lastPoints === undefined
										? 'No hands yet'
										: `Last ${formatDelta(lastPoints)}`}
								</span>
							</div>
							{leaderId === side.id && !isOver && (
								<span className="absolute -top-3 right-3 rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-xs font-black">
									Leading
								</span>
							)}
						</li>
					)
				})}
			</ul>

			{!isOver && (
				<div className="flex flex-col gap-3 sm:flex-row">
					<HandDialog game={game} className="w-full sm:flex-1" />
					{handCount === 0 && <SetupDialog game={game} prominent />}
				</div>
			)}

			<div className="pop rounded-2xl bg-card p-4">
				<h2 className="text-xl">Opening meld</h2>
				<p className="text-sm font-bold text-muted-foreground">
					A side’s first meld each hand needs this many points, by its score going in.
				</p>
				<dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
					{MELD_MINIMUMS.map((row) => (
						<div
							key={row.minimum}
							className="rounded-xl border-2 border-ink bg-background px-3 py-2"
						>
							<dt className="text-xs font-extrabold text-muted-foreground">
								{row.label}
							</dt>
							<dd className="font-heading text-2xl leading-tight">{row.minimum}</dd>
						</div>
					))}
				</dl>
				<p className="mt-3 text-sm font-bold text-muted-foreground">
					Playing to {game.targetScore.toLocaleString('en-US')}. Natural canastas 500,
					mixed 300, red threes 100 each (800 for all four), going out 100 (200
					concealed).
				</p>
			</div>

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
								<tr className="bg-background">
									<th
										scope="col"
										rowSpan={2}
										className="border-b-3 border-ink px-3 py-2 text-left font-black"
									>
										Hand
									</th>
									{game.sides.map((side) => (
										<th
											key={side.id}
											scope="colgroup"
											colSpan={2}
											className="border-l-3 border-ink px-3 pt-2 text-left font-black whitespace-nowrap"
										>
											<span className="inline-flex items-center gap-2">
												<span
													aria-hidden="true"
													className="size-3.5 rounded-full border-2 border-ink"
													style={{
														background: playerColor(side.colorIndex),
													}}
												/>
												{side.name}
											</span>
										</th>
									))}
								</tr>
								<tr className="border-b-3 border-ink bg-background text-sm">
									{game.sides.map((side) => (
										<Fragment key={side.id}>
											<th
												scope="col"
												className="border-l-3 border-ink px-3 pb-2 text-right font-extrabold"
											>
												Points
											</th>
											<th
												scope="col"
												className="px-3 pb-2 text-right font-extrabold"
											>
												Score
											</th>
										</Fragment>
									))}
								</tr>
							</thead>
							<tbody>
								{game.hands.map((hand, h) => (
									<tr
										key={h}
										className="border-b-2 border-foreground/15 last:border-0"
									>
										<th scope="row" className="px-3 py-2 text-left">
											<HandDialog game={game} hand={h + 1} />
										</th>
										{game.sides.map((side, s) => {
											const result = results[s][h]
											const breakdown = hand[s]?.breakdown
											const note = breakdown ? breakdownNote(breakdown) : ''
											return (
												<Fragment key={side.id}>
													<td
														className={cn(
															'border-l-3 border-ink px-3 py-2 text-right align-top font-bold tabular-nums',
															result.points < 0 && 'text-destructive',
														)}
													>
														{formatDelta(result.points)}
														{note && (
															<span className="block min-w-28 text-xs font-extrabold text-balance text-muted-foreground">
																{note}
															</span>
														)}
													</td>
													<td className="px-3 py-2 text-right align-top font-heading text-xl tabular-nums">
														{formatScore(result.total)}
													</td>
												</Fragment>
											)
										})}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}
		</section>
	)
}

export default CanastaDetails
