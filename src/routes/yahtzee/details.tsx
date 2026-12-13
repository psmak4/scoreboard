import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import { TrophyIcon } from '@/components/game/icons'
import BonusDialog from '@/components/yahtzee/bonus-dialog'
import ScoreBoxDialog from '@/components/yahtzee/score-box-dialog'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor, rankByTotal } from '@/lib/player-colors'
import {
	addPlayer,
	CATEGORIES,
	deletePlayer,
	filledCount,
	getTotals,
	getUpNext,
	getWinners,
	LOWER_CATEGORIES,
	UPPER_BONUS_THRESHOLD,
	UPPER_CATEGORIES,
	useYahtzeeStore,
	withTotal,
	type Category,
	type CategoryId,
	type YahtzeePlayer,
} from '@/stores/yahtzee-store'
import { ArrowLeftIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'

type Params = {
	id: string
}

const BackLink = () => (
	<Link
		to={'/yahtzee'}
		className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<ArrowLeftIcon className="size-4" strokeWidth={3} />
		All games
	</Link>
)

/** A light wash of the player's color, for their column when it's their turn. */
const tint = (player: YahtzeePlayer) =>
	`color-mix(in srgb, ${playerColor(player.colorIndex)} 22%, white)`

const SectionRow = ({ label, span }: { label: string; span: number }) => (
	<tr className="border-y-3 border-ink bg-butter">
		<th
			scope="colgroup"
			colSpan={span}
			className="sticky left-0 px-3 py-1.5 text-left font-heading text-base font-normal tracking-wide"
		>
			{label}
		</th>
	</tr>
)

const TotalRow = ({
	label,
	players,
	upNextId,
	strong,
	render,
}: {
	label: ReactNode
	players: YahtzeePlayer[]
	upNextId?: string
	strong?: boolean
	render: (player: YahtzeePlayer) => ReactNode
}) => (
	<tr className={cn('border-b-2 border-ink/15', strong && 'border-t-3 border-t-ink')}>
		<th
			scope="row"
			className={cn(
				'sticky left-0 z-10 bg-white px-3 py-2 text-left text-sm whitespace-nowrap shadow-[inset_-3px_0_0_var(--ink)]',
				strong ? 'font-black' : 'font-extrabold text-muted-foreground',
			)}
		>
			{label}
		</th>
		{players.map((player) => (
			<td
				key={player.id}
				className={cn(
					'px-1 py-2 text-center tabular-nums',
					strong ? 'font-heading text-xl' : 'font-extrabold',
				)}
				style={player.id === upNextId ? { background: tint(player) } : undefined}
			>
				{render(player)}
			</td>
		))}
	</tr>
)

const YahtzeeDetails = () => {
	const { id = '' } = useParams<Params>()
	const games = useYahtzeeStore((state) => state.games)
	const game = games.get(id)
	const [scoring, setScoring] = useState<{ playerId: string; categoryId: CategoryId } | null>(
		null,
	)
	const [bonusFor, setBonusFor] = useState<string | null>(null)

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

	const winners = getWinners(game)
	const isOver = winners.length > 0
	const winnerIds = new Set(winners.map((p) => p.id))
	const upNext = getUpNext(game)
	const standings = rankByTotal(game.players.map(withTotal))
	const started = game.players.some((p) => filledCount(p) > 0)
	const turn = upNext ? filledCount(upNext) + 1 : CATEGORIES.length
	const columns = game.players.length + 1

	const scoringPlayer = game.players.find((p) => p.id === scoring?.playerId)
	const scoreTarget =
		scoring && scoringPlayer ? { player: scoringPlayer, categoryId: scoring.categoryId } : null
	const bonusPlayer = game.players.find((p) => p.id === bonusFor) ?? null

	const categoryRow = (category: Category) => (
		<tr key={category.id} className="border-b-2 border-ink/15">
			<th
				scope="row"
				className="sticky left-0 z-10 bg-white px-3 py-1 text-left font-extrabold whitespace-nowrap shadow-[inset_-3px_0_0_var(--ink)]"
			>
				{category.name}
			</th>
			{game.players.map((player) => {
				const score = player.scores[category.id]
				const isUp = player.id === upNext?.id
				return (
					<td
						key={player.id}
						className="p-1 text-center"
						style={isUp ? { background: tint(player) } : undefined}
					>
						<button
							type="button"
							onClick={() =>
								setScoring({ playerId: player.id, categoryId: category.id })
							}
							aria-label={`${player.name}, ${category.name}: ${
								score === undefined ? 'empty' : score === 0 ? 'scratched' : score
							}`}
							className={cn(
								'h-10 w-full min-w-12 cursor-pointer rounded-lg font-heading text-xl tabular-nums outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
								score === undefined
									? isUp
										? 'border-2 border-dashed border-ink/50 bg-white/70 hover:bg-white'
										: 'hover:bg-butter'
									: 'hover:bg-ink/8',
								score === 0 && 'text-ink/45',
							)}
						>
							{score === undefined ? '' : score === 0 ? '✕' : score}
						</button>
					</td>
				)
			})}
		</tr>
	)

	return (
		<section className="space-y-6">
			<BackLink />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Yahtzee</h1>
				<span className="rounded-full border-3 border-ink bg-white px-3 py-1 text-sm font-extrabold">
					{!started
						? 'Not started'
						: isOver
							? 'Final'
							: `Turn ${turn} of ${CATEGORIES.length}`}
				</span>
			</div>

			{isOver && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-grape p-5 shadow-[6px_6px_0_var(--ink)]"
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
								{winners[0].total} points
								{winners.length > 1 && ', so the win is shared'}
							</p>
						</div>
					</div>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-ink/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add everyone in turn order. Highest total after 13 turns wins.
					</p>
					<AddPlayerDialog onAdd={(name) => addPlayer(name, game.id)} />
				</div>
			) : (
				<>
					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => {
							const filled = filledCount(player)
							const isUp = player.id === upNext?.id

							return (
								<li
									key={player.id}
									className={cn(
										'pop relative flex min-w-0 flex-col rounded-2xl p-3 transition-transform sm:p-4',
										isUp && '-translate-y-1 shadow-[6px_6px_0_var(--ink)]',
									)}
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
													filled === 0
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
										{isUp ? (
											<span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 text-xs">
												Up next
											</span>
										) : (
											<span>
												{filled}/{CATEGORIES.length} boxes
											</span>
										)}
										{started && (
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

					{!isOver && (
						<AddPlayerDialog
							onAdd={(name) => addPlayer(name, game.id)}
							className="h-12 w-full sm:w-48"
						/>
					)}

					<div className="space-y-3">
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<h2 className="text-2xl">Scorecard</h2>
							<p className="text-sm font-bold text-muted-foreground">
								{isOver
									? 'Tap a box to fix it.'
									: upNext
										? `${upNext.name}'s turn. Tap a box to score it.`
										: 'Tap a box to score it.'}
							</p>
						</div>
						<div className="pop overflow-x-auto rounded-2xl bg-white">
							<table className="w-full border-collapse text-base">
								<thead>
									<tr className="bg-butter">
										<th
											scope="col"
											className="sticky left-0 z-10 bg-butter px-3 py-2 text-left font-black shadow-[inset_-3px_0_0_var(--ink)]"
										>
											<span className="sr-only">Box</span>
										</th>
										{game.players.map((player) => (
											<th
												key={player.id}
												scope="col"
												className="px-1 py-2 text-center"
												style={
													player.id === upNext?.id
														? { background: tint(player) }
														: undefined
												}
											>
												<span
													className="inline-block max-w-20 truncate rounded-full border-2 border-ink px-2 py-0.5 text-xs font-black"
													style={{
														background: playerColor(player.colorIndex),
													}}
												>
													{player.name}
												</span>
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									<SectionRow label="Upper section" span={columns} />
									{UPPER_CATEGORIES.map(categoryRow)}
									<TotalRow
										label="Upper total"
										players={game.players}
										upNextId={upNext?.id}
										render={(p) => getTotals(p).upper}
									/>
									<TotalRow
										label={`Bonus (${UPPER_BONUS_THRESHOLD}+)`}
										players={game.players}
										upNextId={upNext?.id}
										render={(p) => {
											const { upperBonus, upperBonusToGo } = getTotals(p)
											if (upperBonusToGo !== null) {
												return (
													<span className="text-xs font-bold text-muted-foreground">
														{upperBonusToGo} to go
													</span>
												)
											}
											return upperBonus
										}}
									/>

									<SectionRow label="Lower section" span={columns} />
									{LOWER_CATEGORIES.map(categoryRow)}
									<TotalRow
										label="Yahtzee bonus"
										players={game.players}
										upNextId={upNext?.id}
										render={(p) => (
											<button
												type="button"
												onClick={() => setBonusFor(p.id)}
												aria-label={`${p.name}, bonus Yahtzees: ${p.yahtzeeBonuses}`}
												className="h-9 w-full min-w-12 cursor-pointer rounded-lg font-extrabold outline-none hover:bg-butter focus-visible:ring-4 focus-visible:ring-ring/60"
											>
												{p.yahtzeeBonuses > 0 ? (
													<span className="font-heading text-xl font-normal">
														{getTotals(p).yahtzeeBonus}
													</span>
												) : (
													<span className="text-ink/45">+</span>
												)}
											</button>
										)}
									/>
									<TotalRow
										label="Lower total"
										players={game.players}
										upNextId={upNext?.id}
										render={(p) => getTotals(p).lower}
									/>
									<TotalRow
										label="Grand total"
										players={game.players}
										upNextId={upNext?.id}
										strong
										render={(p) => getTotals(p).grand}
									/>
								</tbody>
							</table>
						</div>
						<p className="text-sm font-bold text-muted-foreground">
							✕ is a scratched box. Upper boxes ask how many dice matched; the fixed
							boxes score in one tap.
						</p>
					</div>
				</>
			)}

			<ScoreBoxDialog
				gameId={game.id}
				target={scoreTarget}
				onClose={() => setScoring(null)}
			/>
			<BonusDialog gameId={game.id} player={bonusPlayer} onClose={() => setBonusFor(null)} />
		</section>
	)
}

export default YahtzeeDetails
