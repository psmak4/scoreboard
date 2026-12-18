import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { LockIcon } from 'lucide-react'
import BackLink from '@/components/game/back-link'
import GameNotFound from '@/components/game/game-not-found'
import AddPlayerDialog from '@/components/game/add-player-dialog'
import RemovePlayerDialog from '@/components/game/remove-player-dialog'
import Confetti from '@/components/game/confetti'
import PlayAgain from '@/components/game/play-again'
import { TrophyIcon } from '@/components/game/icons'
import RulesDialog from '@/components/qwixx/rules-dialog'
import SheetDialog from '@/components/qwixx/sheet-dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { joinNames, ordinal, playerColor, rankByTotal } from '@/lib/player-colors'
import {
	MAX_PLAYERS,
	MIN_PLAYERS,
	ROWS,
	addPlayer,
	deletePlayer,
	describeEnd,
	endGame,
	endReason,
	getTotals,
	getWinners,
	isBlank,
	isGameOver,
	lockedBy,
	lockedRows,
	playAgain,
	reopenGame,
	rowCrosses,
	summarizeGame,
	useQwixxStore,
	withTotal,
	type QwixxGame,
	type QwixxPlayer,
	type RowInfo,
} from '@/stores/qwixx-store'

/** The four rows across the top: open, or locked and by whom. */
const RowStatus = ({ game }: { game: QwixxGame }) => (
	<ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Rows">
		{ROWS.map((info) => {
			const by = lockedBy(game, info.id)
			return (
				<li
					key={info.id}
					className="flex min-w-0 items-center gap-2 rounded-xl border-3 border-ink px-3 py-1.5"
					style={{ background: info.color }}
				>
					{by.length > 0 && <LockIcon className="size-4 shrink-0" aria-hidden="true" />}
					<span className="min-w-0 leading-tight">
						<span className="block text-sm font-extrabold">{info.name}</span>
						<span className="block text-xs font-bold break-words">
							{by.length > 0
								? `Locked by ${joinNames(by.map((p) => p.name))}`
								: 'Open'}
						</span>
					</span>
				</li>
			)
		})}
	</ul>
)

/** A sheet cell: the points big, the crosses (and a lock) small. */
const CellButton = ({
	player,
	label,
	onClick,
	children,
}: {
	player: QwixxPlayer
	label: string
	onClick: () => void
	children: ReactNode
}) => (
	<button
		type="button"
		onClick={onClick}
		aria-label={`${player.name}, ${label}. Edit sheet`}
		className="flex h-12 w-full min-w-14 cursor-pointer flex-col items-center justify-center rounded-lg leading-none outline-none hover:bg-foreground/8 focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		{children}
	</button>
)

const rowLabel = (info: RowInfo) => `${info.first} → ${info.last}`

const QwixxDetails = () => {
	const { id = '' } = useParams<{ id: string }>()
	const games = useQwixxStore((state) => state.games)
	const game = games.get(id)
	const [editing, setEditing] = useState<string | null>(null)
	const [endError, setEndError] = useState('')

	if (!game) return <GameNotFound backTo="/qwixx" />

	const isOver = isGameOver(game)
	const winners = getWinners(game)
	const winnerIds = new Set(winners.map((p) => p.id))
	const reason = endReason(game)
	const blank = isBlank(game)
	const standings = rankByTotal(game.players.map((p) => withTotal(p, game)))
	const editingPlayer = game.players.find((p) => p.id === editing) ?? null
	const locked = lockedRows(game).length

	const handleEnd = () => {
		try {
			endGame(game.id)
			setEndError('')
		} catch (e) {
			if (e instanceof Error) setEndError(e.message)
		}
	}

	return (
		<section className="space-y-6">
			<BackLink to="/qwixx" />

			<div className="flex flex-wrap items-end justify-between gap-3">
				<h1 className="text-5xl">Qwixx</h1>
				<div className="flex items-center gap-2">
					<span className="rounded-full border-3 border-ink bg-card px-3 py-1 text-sm font-extrabold">
						{blank
							? 'Not started'
							: isOver
								? 'Final'
								: `${locked} of ${game.locksToEnd} rows locked`}
					</span>
					<RulesDialog game={game} />
				</div>
			</div>

			{isOver && (
				<div className="relative">
					<Confetti />
					<div
						role="status"
						className="animate-drop-in pop flex items-center gap-4 rounded-3xl bg-tangerine p-5 shadow-[6px_6px_0_var(--ink)]"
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
								{winners.length > 1 && ', so the win is shared'}.{' '}
								{reason && describeEnd(reason)}.
							</p>
						</div>
					</div>
					<PlayAgain
						summary={summarizeGame(game)}
						path="/qwixx"
						onPlayAgain={() => playAgain(game.id)}
						keeps="Same players and house rules, fresh sheets."
					/>
					<button
						type="button"
						onClick={() => reopenGame(game.id)}
						className="mt-3 rounded-md text-sm font-extrabold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						Not over yet? Keep playing
					</button>
				</div>
			)}

			{!isOver && reason && (
				<div
					role="status"
					className="pop flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-sun p-4 font-extrabold"
				>
					<div>
						<p className="font-heading text-2xl leading-none tracking-wide">
							That’s the game!
						</p>
						<p className="mt-1">
							{describeEnd(reason)}. Check everyone’s sheet is in, then end it.
						</p>
						{endError && (
							<p role="alert" className="mt-1 text-sm text-destructive">
								{endError}
							</p>
						)}
					</div>
					<Button onClick={handleEnd}>End game</Button>
				</div>
			)}

			{game.players.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-3xl border-3 border-dashed border-foreground/40 px-6 py-10 text-center">
					<h2 className="text-3xl">Who's playing?</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Add {MIN_PLAYERS} to {MAX_PLAYERS} players. Enter each sheet as you go or
						when the game ends.
					</p>
					<AddPlayerDialog
						onAdd={(seat) => addPlayer(seat, game.id)}
						seated={game.players}
						maxPlayers={MAX_PLAYERS}
					/>
				</div>
			) : (
				<>
					<RowStatus game={game} />

					<ul
						className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5"
						aria-label="Standings"
					>
						{standings.map(({ player, rank }) => (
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
											losing={`their sheet (${player.total} points)`}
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
										{player.penalties > 0
											? `${player.penalties} penalt${player.penalties === 1 ? 'y' : 'ies'}`
											: 'No penalties'}
									</span>
									{!blank && (
										<span className="inline-flex items-center gap-0.5">
											{winnerIds.has(player.id) && (
												<TrophyIcon className="size-4" />
											)}
											{ordinal(rank)}
										</span>
									)}
								</div>
							</li>
						))}
					</ul>

					{!isOver && game.players.length < MAX_PLAYERS && (
						<AddPlayerDialog
							onAdd={(seat) => addPlayer(seat, game.id)}
							seated={game.players}
							maxPlayers={MAX_PLAYERS}
							className="h-12 w-full sm:w-48"
						/>
					)}

					<div className="space-y-3">
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<h2 className="text-2xl">Sheets</h2>
							<p className="text-sm font-bold text-muted-foreground">
								Tap a player’s column to enter their crosses.
							</p>
						</div>
						<div className="pop overflow-x-auto rounded-2xl bg-card">
							<table className="w-full border-collapse text-base">
								<thead>
									<tr className="bg-background">
										<th
											scope="col"
											className="sticky left-0 z-10 bg-background px-3 py-2 text-left font-black shadow-[inset_-3px_0_0_var(--ink)]"
										>
											<span className="sr-only">Row</span>
										</th>
										{game.players.map((player) => (
											<th
												key={player.id}
												scope="col"
												className="px-1 py-2 text-center"
											>
												<button
													type="button"
													onClick={() => setEditing(player.id)}
													aria-label={`Edit ${player.name}’s sheet`}
													className="inline-block max-w-24 cursor-pointer truncate rounded-full border-2 border-ink px-2 py-0.5 text-xs font-black outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
													style={{
														background: playerColor(player.colorIndex),
													}}
												>
													{player.name}
												</button>
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{ROWS.map((info) => (
										<tr
											key={info.id}
											className="border-b-2 border-foreground/15"
										>
											<th
												scope="row"
												className="sticky left-0 z-10 bg-card px-3 py-1 text-left whitespace-nowrap shadow-[inset_-3px_0_0_var(--ink)]"
											>
												<span className="flex items-center gap-2">
													<span
														aria-hidden="true"
														className="h-6 w-2.5 shrink-0 rounded-full border-2 border-ink"
														style={{ background: info.color }}
													/>
													<span>
														<span className="block font-extrabold leading-tight">
															{info.name}
														</span>
														<span className="block text-xs font-bold text-muted-foreground">
															{rowLabel(info)}
														</span>
													</span>
												</span>
											</th>
											{game.players.map((player) => {
												const row = player.rows[info.id]
												const crosses = rowCrosses(row)
												const points = getTotals(player, game).rows[info.id]
												return (
													<td key={player.id} className="p-1 text-center">
														<CellButton
															player={player}
															label={`${info.name}: ${crosses} crosses${row.locked ? ', locked' : ''}, ${points} points`}
															onClick={() => setEditing(player.id)}
														>
															<span
																className={cn(
																	'font-heading text-xl tabular-nums',
																	crosses === 0 &&
																		'text-foreground/35',
																)}
															>
																{points}
															</span>
															<span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-extrabold text-muted-foreground">
																{crosses}✕
																{row.locked && (
																	<LockIcon
																		className="size-3"
																		aria-hidden="true"
																	/>
																)}
															</span>
														</CellButton>
													</td>
												)
											})}
										</tr>
									))}
									<tr className="border-b-2 border-foreground/15">
										<th
											scope="row"
											className="sticky left-0 z-10 bg-card px-3 py-1 text-left whitespace-nowrap shadow-[inset_-3px_0_0_var(--ink)]"
										>
											<span className="block font-extrabold leading-tight">
												Penalties
											</span>
											<span className="block text-xs font-bold text-muted-foreground">
												−{game.penaltyPoints} each
											</span>
										</th>
										{game.players.map((player) => (
											<td key={player.id} className="p-1 text-center">
												<CellButton
													player={player}
													label={`${player.penalties} penalties`}
													onClick={() => setEditing(player.id)}
												>
													<span
														className={cn(
															'font-heading text-xl tabular-nums',
															player.penalties === 0 &&
																'text-foreground/35',
														)}
													>
														{player.penalties === 0
															? 0
															: `−${getTotals(player, game).penalty}`}
													</span>
													<span className="mt-0.5 text-xs font-extrabold text-muted-foreground">
														{player.penalties}/{game.penaltiesToEnd}
													</span>
												</CellButton>
											</td>
										))}
									</tr>
									<tr className="border-t-3 border-t-ink">
										<th
											scope="row"
											className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-black shadow-[inset_-3px_0_0_var(--ink)]"
										>
											Total
										</th>
										{game.players.map((player) => (
											<td
												key={player.id}
												className="px-1 py-2 text-center font-heading text-2xl tabular-nums"
											>
												{getTotals(player, game).total}
											</td>
										))}
									</tr>
								</tbody>
							</table>
						</div>
						<p className="text-sm font-bold text-muted-foreground">
							Each row scores by its crosses: 1, 3, 6, 10, 15… up to 78 for 12. A lock
							counts as a cross.
						</p>
					</div>
				</>
			)}

			<SheetDialog game={game} player={editingPlayer} onClose={() => setEditing(null)} />
		</section>
	)
}

export default QwixxDetails
