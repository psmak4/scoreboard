import { ArrowLeftIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import DeleteGameDialog from '@/components/game/delete-game-dialog'
import { ColorDots, StatusBadge } from '@/components/game/landing/summary-bits'
import { withCurrentName } from '@/lib/current-names'
import { Button } from '@/components/ui/button'
import {
	filterHistory,
	HISTORY_PAGE_SIZE,
	historyPlayers,
	parseStatusFilter,
	STATUS_FILTERS,
} from '@/lib/game-history'
import { gameDateFormat, sortStandings, type GameSummary } from '@/lib/game-summary'
import type { GameEntry } from '@/lib/games'
import { joinNames } from '@/lib/player-colors'
import type { Profile } from '@/stores/roster-store'

type Props = {
	game: GameEntry
	/** Every saved game, most recently played first, with saved players under their current names. */
	summaries: GameSummary[]
	lowWins: boolean
	roster: Map<string, Profile>
	onDeleteGame: (id: string) => void
}

/** One saved game as a compact row: date, status, who played, delete. */
const HistoryRow = ({
	path,
	summary,
	lowWins,
	onDelete,
}: {
	path: string
	summary: GameSummary
	lowWins: boolean
	onDelete: () => void
}) => {
	const standings = sortStandings(summary.players, { lowWins })
	return (
		<li className="pop-sm relative flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
			<div className="min-w-0 flex-1 space-y-1">
				<div className="flex flex-col items-start gap-1">
					<Link
						to={`${path}/${summary.id}`}
						className="font-heading text-lg tracking-wide outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-4 focus-visible:after:ring-ring/60"
					>
						{gameDateFormat.format(summary.updatedAt)}
					</Link>
					<span className="text-xs font-extrabold">
						<StatusBadge summary={summary} />
					</span>
				</div>
				{standings.length > 0 ? (
					<p className="flex min-w-0 items-center gap-2 text-sm font-bold">
						<ColorDots players={standings.slice(0, 6)} />
						<span className="truncate">{joinNames(standings.map((p) => p.name))}</span>
					</p>
				) : (
					<p className="text-sm font-bold text-muted-foreground">No players yet</p>
				)}
			</div>
			<div className="relative z-10">
				<DeleteGameDialog createdAt={summary.createdAt} onDelete={onDelete} />
			</div>
		</li>
	)
}

/**
 * Calls `onReach` (keep it stable) when the end of the list scrolls into view, so more rows
 * load as you scroll. The button beside it does the same for anyone who'd
 * rather tap (or whose browser has no IntersectionObserver).
 */
const useOnReach = (onReach: () => void, active: boolean, shown: number) => {
	const ref = useRef<HTMLDivElement>(null)
	useEffect(() => {
		const node = ref.current
		if (!active || !node || typeof IntersectionObserver === 'undefined') return
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) onReach()
			},
			{ rootMargin: '400px 0px' },
		)
		observer.observe(node)
		return () => observer.disconnect()
		// Observing afresh after each page fires again if the end is still in view.
	}, [active, onReach, shown])
	return ref
}

const HistoryList = ({
	path,
	games,
	lowWins,
	onDeleteGame,
}: {
	path: string
	games: GameSummary[]
	lowWins: boolean
	onDeleteGame: (id: string) => void
}) => {
	const [shown, setShown] = useState(HISTORY_PAGE_SIZE)
	const more = games.length - shown
	const showMore = useCallback(() => setShown((n) => n + HISTORY_PAGE_SIZE), [])
	const sentinel = useOnReach(showMore, more > 0, shown)

	return (
		<>
			<ul className="space-y-3">
				{games.slice(0, shown).map((summary) => (
					<HistoryRow
						key={summary.id}
						path={path}
						summary={summary}
						lowWins={lowWins}
						onDelete={() => onDeleteGame(summary.id)}
					/>
				))}
			</ul>
			{more > 0 && (
				<div ref={sentinel} className="flex justify-center pt-2">
					<Button variant="outline" onClick={showMore}>
						Show {Math.min(more, HISTORY_PAGE_SIZE)} more
					</Button>
				</div>
			)}
		</>
	)
}

/**
 * Every saved game of one kind, most recently played first, at /<game>/games: compact rows,
 * filters for in progress or finished and for who played, more as you scroll.
 * The filters live in the URL so Back from a game returns to the same view.
 */
const GameHistory = ({ game, summaries, lowWins, roster, onDeleteGame }: Props) => {
	const { path, name, color, Art } = game
	const [params, setParams] = useSearchParams()
	const status = parseStatusFilter(params.get('status'))
	const players = historyPlayers(summaries).map((p) => withCurrentName(p, roster))
	const playerParam = params.get('player')
	const player = players.some((p) => p.key === playerParam) ? playerParam : null
	const games = filterHistory(summaries, { status, player })

	const setFilter = (key: 'status' | 'player', value: string | null) =>
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev)
				if (value && value !== 'all') next.set(key, value)
				else next.delete(key)
				return next
			},
			{ replace: true },
		)

	return (
		<div className="space-y-6">
			{/* The games here live on this device only, so search engines get nothing to index. */}
			<meta name="robots" content="noindex" />
			<Link
				to={path}
				className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
			>
				<ArrowLeftIcon className="size-4" strokeWidth={3} />
				{name}
			</Link>

			<header
				className="pop flex items-center gap-4 rounded-3xl p-5 sm:p-6"
				style={{ background: color }}
			>
				<div className="min-w-0 flex-1">
					<h1 className="text-5xl leading-none">{name} games</h1>
					<p className="mt-2 font-extrabold">
						{summaries.length === 1
							? 'One saved game'
							: `${summaries.length} saved games`}
						, most recently played first.
					</p>
				</div>
				<Art className="hidden w-24 shrink-0 sm:block" />
			</header>

			{summaries.length === 0 ? (
				<section className="pop flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-10 text-center">
					<Art className="animate-wiggle w-32" />
					<h2 className="text-3xl">Nothing saved yet</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Every {name} game you play lands here.
					</p>
					<Button size="lg" nativeButton={false} render={<Link to={path} />}>
						Start a game
					</Button>
				</section>
			) : (
				<>
					<div className="flex flex-wrap items-end gap-3">
						<div
							role="group"
							aria-label="Show"
							className="pop-sm inline-flex rounded-xl bg-white p-1"
						>
							{STATUS_FILTERS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={status === option.value}
									onClick={() => setFilter('status', option.value)}
									className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60 aria-pressed:bg-ink aria-pressed:text-sun"
								>
									{option.label}
								</button>
							))}
						</div>
						{players.length > 1 && (
							<label className="flex min-w-0 items-center gap-2 text-sm font-extrabold">
								Player
								<select
									value={player ?? ''}
									onChange={(e) => setFilter('player', e.target.value || null)}
									className="pop-sm h-10 min-w-0 cursor-pointer rounded-xl bg-white px-2 font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
								>
									<option value="">Everyone</option>
									{players.map((p) => (
										<option key={p.key} value={p.key}>
											{p.name}
										</option>
									))}
								</select>
							</label>
						)}
					</div>

					{games.length === 0 ? (
						<section className="pop flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-8 text-center">
							<p className="text-2xl font-heading">No games match</p>
							<Button
								variant="outline"
								onClick={() => setParams({}, { replace: true })}
							>
								Show every game
							</Button>
						</section>
					) : (
						<HistoryList
							// A new filter starts back at the first page.
							key={`${status}|${player ?? ''}`}
							path={path}
							games={games}
							lowWins={lowWins}
							onDeleteGame={onDeleteGame}
						/>
					)}
				</>
			)}
		</div>
	)
}

export default GameHistory
