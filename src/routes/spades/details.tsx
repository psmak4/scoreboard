import HandDialog from '@/components/spades/hand-dialog'
import TargetScoreDialog from '@/components/spades/target-score-dialog'
import TeamsDialog from '@/components/spades/teams-dialog'
import Confetti from '@/components/game/confetti'
import { TrophyIcon } from '@/components/game/icons'
import { cn } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	BAG_LIMIT,
	getStandings,
	getWinner,
	scoreGame,
	seatName,
	useSpadesStore,
	type SpadesTeam,
	type TeamHand,
} from '@/stores/spades-store'
import { ArrowLeftIcon } from 'lucide-react'
import { Fragment } from 'react'
import { Link, useParams } from 'react-router'

type Params = {
	id: string
}

const BackLink = () => (
	<Link
		to={'/spades'}
		className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<ArrowLeftIcon className="size-4" strokeWidth={3} />
		All games
	</Link>
)

const formatDelta = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0')

/** "Ann & Bob", or nothing when neither partner has a name yet. */
const partnersLabel = (team: SpadesTeam) => {
	const names = team.players.map((p) => p.trim()).filter(Boolean)
	return names.length === 0 ? '' : names.join(' & ')
}

/** "4", "4 + nil", "nil + blind nil": the bid as it was called. */
const bidLabel = (hand: TeamHand) => {
	const nils = hand.nils.map((n) => (n.blind ? 'blind nil' : 'nil'))
	return [...(hand.bid > 0 ? [String(hand.bid)] : []), ...nils].join(' + ')
}

/** Ten little pips that fill up as bags pile up toward the penalty. */
const BagMeter = ({ bags }: { bags: number }) => (
	<span className="inline-flex items-center gap-1.5" aria-label={`${bags} of ${BAG_LIMIT} bags`}>
		<span className="inline-flex gap-0.5" aria-hidden="true">
			{Array.from({ length: BAG_LIMIT }, (_, i) => (
				<span
					key={i}
					className={cn(
						'size-2 rounded-full border-[1.5px] border-ink',
						i < bags ? (bags >= 7 ? 'bg-ink' : 'bg-white') : 'bg-transparent',
					)}
				/>
			))}
		</span>
		<span>
			{bags} {bags === 1 ? 'bag' : 'bags'}
		</span>
	</span>
)

const SpadesDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useSpadesStore((state) => state.games)
	const game = games.get(id)

	if (!game) {
		return (
			<section className="space-y-4">
				<BackLink />
				<div className="pop rounded-3xl bg-white p-6">
					<h1 className="text-3xl">Game not found</h1>
					<p className="mt-1 font-bold text-muted-foreground">
						It may have been deleted on this device.
					</p>
				</div>
			</section>
		)
	}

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

	return (
		<section className="space-y-6">
			<BackLink />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Spades</h1>
				<div className="flex flex-wrap items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-white px-3 py-1 text-sm font-extrabold">
						{handCount === 0
							? 'Not started'
							: isOver
								? 'Final'
								: `${handCount} ${handCount === 1 ? 'hand' : 'hands'} played`}
					</span>
					<TeamsDialog game={game} />
					<TargetScoreDialog game={game} />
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
				</div>
			)}

			<ul className="grid grid-cols-2 gap-3 sm:gap-4" aria-label="Standings">
				{standings.map(({ team, total, bagsCarried, lastPoints }) => {
					const partners = partnersLabel(team)
					const isWinner = winner?.id === team.id
					return (
						<li
							key={team.id}
							className="pop relative flex min-w-0 flex-col rounded-2xl p-3 sm:p-4"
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
							<div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm font-extrabold">
								<BagMeter bags={bagsCarried} />
								<span className="inline-flex items-center gap-0.5">
									{isWinner && <TrophyIcon className="size-4" />}
									{lastPoints === undefined
										? 'No hands yet'
										: `Last ${formatDelta(lastPoints)}`}
								</span>
							</div>
							{leaderId === team.id && !isOver && (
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
					{handCount === 0 && <TeamsDialog game={game} prominent />}
				</div>
			)}

			<p className="text-sm font-bold text-muted-foreground">
				Playing to {game.targetScore}. Making a bid scores 10 a trick, each overtrick is a
				bag worth 1, and every {BAG_LIMIT} bags costs 100. Nil is worth 100, blind nil 200.
			</p>

			{handCount > 0 && (
				<div className="space-y-3">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 className="text-2xl">Hand by hand</h2>
						<p className="text-sm font-bold text-muted-foreground">
							Tap a hand number to fix or delete it.
						</p>
					</div>
					<div className="pop overflow-x-auto rounded-2xl bg-white">
						<table className="w-full border-collapse text-base">
							<thead>
								<tr className="bg-butter">
									<th
										scope="col"
										rowSpan={2}
										className="border-b-3 border-ink px-3 py-2 text-left font-black"
									>
										Hand
									</th>
									{game.teams.map((team) => (
										<th
											key={team.id}
											scope="colgroup"
											colSpan={3}
											className="border-l-3 border-ink px-3 pt-2 text-left font-black whitespace-nowrap"
										>
											<span className="inline-flex items-center gap-2">
												<span
													aria-hidden="true"
													className="size-3.5 rounded-full border-2 border-ink"
													style={{
														background: playerColor(team.colorIndex),
													}}
												/>
												{team.name}
											</span>
										</th>
									))}
								</tr>
								<tr className="border-b-3 border-ink bg-butter text-sm">
									{game.teams.map((team) => (
										<Fragment key={team.id}>
											<th
												key={`${team.id}-bid`}
												scope="col"
												className="border-l-3 border-ink px-3 pb-2 text-left font-extrabold whitespace-nowrap"
											>
												Bid · Took
											</th>
											<th
												key={`${team.id}-points`}
												scope="col"
												className="px-3 pb-2 text-right font-extrabold"
											>
												Points
											</th>
											<th
												key={`${team.id}-total`}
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
									<tr key={h} className="border-b-2 border-ink/15 last:border-0">
										<th scope="row" className="px-3 py-2 text-left">
											<HandDialog game={game} hand={h + 1} />
										</th>
										{game.teams.map((team, t) => {
											const teamHand = hand[t]
											const result = results[t][h]
											return (
												<Fragment key={team.id}>
													<td
														key={`${team.id}-bid`}
														className="border-l-3 border-ink px-3 py-2 align-top font-bold"
													>
														<span className="whitespace-nowrap tabular-nums">
															{bidLabel(teamHand)} · {teamHand.tricks}
														</span>
														<span className="block text-xs font-extrabold text-muted-foreground">
															{[
																result.madeBid === false && 'Set',
																...teamHand.nils.map(
																	(n) =>
																		`${seatName(team, n.seat)} ${n.tricks === 0 ? 'made' : 'missed'} ${n.blind ? 'blind nil' : 'nil'}`,
																),
																result.bagPenalty && `−100 bags`,
															]
																.filter(Boolean)
																.join(' · ')}
														</span>
													</td>
													<td
														key={`${team.id}-points`}
														className={cn(
															'px-3 py-2 text-right align-top font-bold tabular-nums',
															result.points < 0 && 'text-destructive',
														)}
													>
														{formatDelta(result.points)}
													</td>
													<td
														key={`${team.id}-total`}
														className="px-3 py-2 text-right align-top font-heading text-xl tabular-nums"
													>
														{result.total}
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

export default SpadesDetails
