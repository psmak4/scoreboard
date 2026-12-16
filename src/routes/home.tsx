import { SearchIcon, XIcon } from 'lucide-react'
import { useId, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router'
import MiniScoreboard from '@/components/game/landing/mini-scoreboard'
import { ProgressBadge } from '@/components/game/saved-games-list'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { withCurrentNames } from '@/lib/current-names'
import { byLastPlayed, gameDateFormat, isFinished, type GameSummary } from '@/lib/game-summary'
import { GAME_CATEGORIES, GAMES, type GameCategory, type GameEntry } from '@/lib/games'
import { matchesSearch } from '@/lib/game-search'
import { combineSavedGames } from '@/lib/saved-games'
import { cn } from '@/lib/utils'
import { useRosterStore } from '@/stores/roster-store'

/** How many games the Continue playing and Recently played rows show at most. */
const ROW_LIMIT = 4

const allSaved = combineSavedGames(GAMES.map((game) => game.saved))

/**
 * Nothing saved: what the page is prerendered with at build time, so the
 * browser hydrates with it too before filling in this device's games.
 */
const NOTHING_SAVED: GameSummary[][] = GAMES.map(() => [])
const nothingSaved = () => NOTHING_SAVED

/** Every game's saved games, summarized most recently played first, in `GAMES` order. */
const useAllSaved = () =>
	useSyncExternalStore(allSaved.subscribe, allSaved.getSnapshot, nothingSaved)

const pressIn =
	'outline-none transition-[transform,box-shadow] duration-100 focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-x-1 active:translate-y-1'

/** A game you're in the middle of: its standings so far, and one tap back in. */
const ContinueCard = ({ game, summary }: { game: GameEntry; summary: GameSummary }) => {
	const { Art } = game
	return (
		<Link
			to={`${game.path}/${summary.id}`}
			aria-label={`Continue ${game.name}, ${summary.progress}, last played ${gameDateFormat.format(summary.updatedAt)}`}
			className={cn(
				'pop flex overflow-hidden rounded-3xl bg-white active:shadow-[1px_1px_0_var(--ink)]',
				pressIn,
			)}
		>
			<span
				aria-hidden="true"
				className="flex w-20 shrink-0 items-center justify-center border-r-3 border-ink sm:w-24"
				style={{ background: game.color }}
			>
				<Art className="w-16 -rotate-6 sm:w-20" />
			</span>
			<span className="flex min-w-0 flex-1 flex-col gap-2 p-4">
				<span className="flex flex-wrap items-baseline justify-between gap-x-2">
					<span className="font-heading text-2xl">{game.name}</span>
					<span className="text-xs font-extrabold text-muted-foreground">
						{gameDateFormat.format(summary.updatedAt)}
					</span>
				</span>
				<span className="self-start text-sm font-extrabold">
					<ProgressBadge highlight>{summary.progress}</ProgressBadge>
				</span>
				<MiniScoreboard summary={summary} lowWins={game.lowWins} limit={3} />
			</span>
		</Link>
	)
}

/** A big card for a game you've played lately, ready for the next one. */
const GameCard = ({ game, savedCount }: { game: GameEntry; savedCount: number }) => {
	const { Art } = game
	const id = useId()

	return (
		<Link
			to={game.path}
			aria-label={`Play ${game.name}`}
			aria-describedby={`${id}-blurb ${id}-count`}
			className={cn(
				'pop relative flex flex-col gap-3 overflow-hidden rounded-3xl p-4 sm:gap-4 sm:p-5 shadow-[6px_6px_0_var(--ink)] active:shadow-[2px_2px_0_var(--ink)]',
				pressIn,
			)}
			style={{ background: game.color }}
		>
			<Art className="absolute -top-2 -right-4 w-24 rotate-6 sm:w-36" />
			<div className="pr-20 sm:pr-28">
				<h3 className="text-3xl sm:text-4xl">{game.name}</h3>
				<p id={`${id}-blurb`} className="mt-1 font-bold max-sm:sr-only">
					{game.blurb}
				</p>
			</div>
			<span
				id={`${id}-count`}
				className="mt-auto self-start rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold"
			>
				{savedCount} saved {savedCount === 1 ? 'game' : 'games'}
			</span>
		</Link>
	)
}

/** A small tile in the All games grid: the game's color, its picture and its name. */
const GameTile = ({ game }: { game: GameEntry }) => {
	const { Art } = game
	return (
		<Link
			to={game.path}
			aria-label={`Play ${game.name}`}
			className={cn(
				'pop relative flex min-h-28 flex-col justify-end overflow-hidden rounded-2xl p-3 sm:min-h-32 active:shadow-[1px_1px_0_var(--ink)]',
				pressIn,
			)}
			style={{ background: game.color }}
		>
			<Art className="absolute -top-1 -right-3 w-20 rotate-6 sm:w-24" />
			<span className="relative font-heading text-xl leading-tight sm:text-2xl">
				{game.name}
			</span>
		</Link>
	)
}

type Filter = GameCategory | 'all'

const isFilter = (value: string | null): value is Filter =>
	value === 'all' || GAME_CATEGORIES.some((c) => c.id === value)

const Chip = ({
	pressed,
	count,
	onClick,
	children,
}: {
	pressed: boolean
	count: number
	onClick: () => void
	children: string
}) => (
	<button
		type="button"
		aria-pressed={pressed}
		onClick={onClick}
		className={cn(
			'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1.5 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
			pressed ? 'bg-ink text-sun' : 'bg-white',
		)}
	>
		{children}
		<span
			className={cn(
				'rounded-full px-1.5 text-xs tabular-nums',
				pressed ? 'bg-sun text-ink' : 'bg-butter',
			)}
		>
			{count}
		</span>
	</button>
)

/** Every game as a tile, narrowed by what it's played with and a search. */
const AllGames = ({ showHeading }: { showHeading: boolean }) => {
	const [params, setParams] = useSearchParams()
	const typeParam = params.get('type')
	const filter: Filter = isFilter(typeParam) ? typeParam : 'all'
	const query = params.get('q') ?? ''
	const searchId = useId()

	const update = (changes: Record<string, string>) =>
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev)
				for (const [key, value] of Object.entries(changes)) {
					if (value && !(key === 'type' && value === 'all')) next.set(key, value)
					else next.delete(key)
				}
				return next
			},
			{ replace: true, preventScrollReset: true },
		)

	const searched = GAMES.filter((game) => matchesSearch(game, query))
	const shown = searched.filter((game) => filter === 'all' || game.category === filter)
	const hiddenByFilter = searched.length - shown.length
	const filterLabel = GAME_CATEGORIES.find((c) => c.id === filter)?.label

	return (
		<section aria-labelledby="all-games-heading" className="space-y-4">
			<h2 id="all-games-heading" className={showHeading ? 'text-3xl' : 'sr-only'}>
				All games
			</h2>

			<div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center sm:justify-between">
				<div className="relative sm:w-64">
					<label htmlFor={searchId} className="sr-only">
						Find a game
					</label>
					<SearchIcon
						className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
						strokeWidth={3}
						aria-hidden="true"
					/>
					<Input
						id={searchId}
						type="search"
						value={query}
						onChange={(e) => update({ q: e.target.value })}
						placeholder="Find a game"
						autoComplete="off"
						className="h-11 pr-10 pl-10 [&::-webkit-search-cancel-button]:hidden"
					/>
					{query && (
						<button
							type="button"
							onClick={() => update({ q: '' })}
							aria-label="Clear search"
							className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							<XIcon className="size-5" strokeWidth={3} aria-hidden="true" />
						</button>
					)}
				</div>
				<div
					role="group"
					aria-label="Show games played with"
					className="flex flex-wrap gap-2 py-1"
				>
					<Chip
						pressed={filter === 'all'}
						count={searched.length}
						onClick={() => update({ type: 'all' })}
					>
						All
					</Chip>
					{GAME_CATEGORIES.map((category) => (
						<Chip
							key={category.id}
							pressed={filter === category.id}
							count={searched.filter((g) => g.category === category.id).length}
							onClick={() => update({ type: category.id })}
						>
							{category.label}
						</Chip>
					))}
				</div>
			</div>

			<p className="sr-only" aria-live="polite">
				{shown.length === 1 ? '1 game' : `${shown.length} games`}
			</p>

			{shown.length > 0 ? (
				<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
					{shown.map((game) => (
						<li key={game.path} className="grid">
							<GameTile game={game} />
						</li>
					))}
				</ul>
			) : (
				<div className="flex flex-col items-center gap-2 rounded-3xl border-3 border-dashed border-ink/40 px-6 py-10 text-center">
					<p className="font-heading text-2xl">
						{query ? `No “${query}” in the game closet` : 'Nothing on this shelf yet'}
					</p>
					<p className="max-w-xs font-bold text-muted-foreground">
						{hiddenByFilter > 0
							? `${hiddenByFilter === 1 ? 'One game matches' : `${hiddenByFilter} games match`} outside ${filterLabel}.`
							: 'Check the spelling, or try another name for it.'}
					</p>
					<Button variant="outline" onClick={() => update({ q: '', type: 'all' })}>
						Show every game
					</Button>
				</div>
			)}
		</section>
	)
}

const HomePage = () => {
	const allSummaries = useAllSaved()
	const roster = useRosterStore((s) => s.players)

	const played = GAMES.map((game, i) => ({ game, summaries: allSummaries[i] })).filter(
		(p) => p.summaries.length > 0,
	)

	// Games nobody has won yet, most recently played first, across every game. A game nobody
	// joined is left out: there's nothing to pick back up.
	const inProgress = played
		.flatMap(({ game, summaries }) =>
			summaries
				.filter((s) => !isFinished(s) && s.players.length > 0)
				.map((summary) => ({ game, summary })),
		)
		.sort((a, b) => byLastPlayed(a.summary, b.summary))
		.slice(0, ROW_LIMIT)

	// The games played most recently first, other than the ones already
	// in Continue playing, so each game shows up once at the top.
	const continuing = new Set(inProgress.map(({ game }) => game.path))
	const recent = played
		.filter(({ game }) => !continuing.has(game.path))
		.sort((a, b) => byLastPlayed(a.summaries[0], b.summaries[0]))
		.slice(0, ROW_LIMIT)

	return (
		<div className="space-y-10">
			<div>
				<h1 className="text-4xl sm:text-5xl">Pick a game</h1>
				<p className="mt-1 text-lg font-bold text-muted-foreground">
					Keep score, crown a winner, skip the pencil.
				</p>
			</div>

			{inProgress.length > 0 && (
				<section aria-labelledby="continue-heading" className="space-y-4">
					<h2 id="continue-heading" className="text-3xl">
						Continue playing
					</h2>
					<ul className="grid gap-4 sm:grid-cols-2">
						{inProgress.map(({ game, summary }) => (
							<li key={`${game.path}/${summary.id}`} className="grid">
								<ContinueCard
									game={game}
									summary={withCurrentNames(summary, roster)}
								/>
							</li>
						))}
					</ul>
				</section>
			)}

			{recent.length > 0 && (
				<section aria-labelledby="recent-heading" className="space-y-4">
					<h2 id="recent-heading" className="text-3xl">
						Recently played
					</h2>
					<ul className="grid gap-5 sm:grid-cols-2">
						{recent.map(({ game, summaries }) => (
							<li key={game.path} className="grid">
								<GameCard game={game} savedCount={summaries.length} />
							</li>
						))}
					</ul>
				</section>
			)}

			<AllGames showHeading={played.length > 0} />
		</div>
	)
}

export default HomePage
