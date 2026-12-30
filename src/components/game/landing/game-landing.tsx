import { ArrowRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import DeleteGameDialog from '@/components/game/delete-game-dialog'
import GameHero from '@/components/game/landing/game-hero'
import GameHistory from '@/components/game/landing/game-history'
import GroupStartDialog from '@/components/game/landing/group-start-dialog'
import MiniScoreboard from '@/components/game/landing/mini-scoreboard'
import RulesCard from '@/components/game/landing/rules-card'
import StatsCard, { type ExtraStat } from '@/components/game/landing/stats-card'
import { ColorDots, StatusBadge } from '@/components/game/landing/summary-bits'
import { withCurrentName, withCurrentNames } from '@/lib/current-names'
import { Button } from '@/components/ui/button'
import type { BaseGame } from '@/lib/game-store'
import {
	computeStats,
	findGameInProgress,
	gameDateFormat,
	findLastTable,
	type GameSummary,
} from '@/lib/game-summary'
import { recentSavedGames } from '@/lib/game-history'
import { summarizeAll } from '@/lib/saved-games'
import type { GameEntry, GameView } from '@/lib/games'
import { howToPlayPath } from '@/lib/how-to-play'
import { scoreSheetPath } from '@/lib/score-sheet'
import { joinNames } from '@/lib/player-colors'
import { useRosterStore } from '@/stores/roster-store'

/** Someone to seat in a new game: from the last table, or from a group. */
export type NewGameSeat = { id: string; name: string; colorIndex: number; profileId?: string }

type Props<G extends BaseGame> = {
	/** The game's registry entry; it must have `about`. */
	game: GameEntry
	games: Map<string, G>
	/** Turns one saved game into what the landing page shows. */
	summarize: (game: G) => GameSummary
	/** True for games where the lowest total wins. */
	lowWins?: boolean
	/** Starts a game and returns its id; given a table, seats those players. */
	onNewGame: (table?: NewGameSeat[]) => string
	onDeleteGame: (id: string) => void
	/** Game-specific records, shown as extra Hall of fame tiles. */
	extraStats?: ExtraStat[]
	/** More to read at the bottom of the landing page, like how to keep score. */
	children?: ReactNode
	/** "history" shows every saved game at /<game>/games instead of the landing page. */
	view?: GameView
}

/**
 * A game's landing page: hero banner, one-tap start or continue, stats, quick
 * rules and the newest few saved games as mini scoreboards, with a link to the
 * rest at /<game>/games. Everything game-specific comes
 * from the registry's `about` and the game's `summarize`.
 */
const GameLanding = <G extends BaseGame>({
	game,
	games,
	summarize,
	lowWins = false,
	onNewGame,
	onDeleteGame,
	extraStats,
	view = 'landing',
	children,
}: Props<G>) => {
	const navigate = useNavigate()
	const { about, path, name, color, Art } = game
	if (!about) throw new Error(`${name} has no landing page content in the game registry`)

	// A damaged saved game is left out here rather than taking the whole page
	// down; opening it shows the error screen, with a way to download its data.
	const summaries = summarizeAll(games.values(), summarize, name)
	const inProgress = findGameInProgress(summaries)
	const roster = useRosterStore((s) => s.players)
	// Saved players show (and rejoin) under their current name.
	const lastTable = findLastTable(summaries).map((p) => withCurrentName(p, roster))
	const stats = computeStats(summaries, { lowWins })
	stats.leaderboard = stats.leaderboard.map((row) => withCurrentName(row, roster))

	if (view === 'history') {
		return (
			<GameHistory
				game={game}
				summaries={summaries.map((s) => withCurrentNames(s, roster))}
				lowWins={lowWins}
				roster={roster}
				onDeleteGame={onDeleteGame}
			/>
		)
	}

	// The Continue card already shows the game in progress, so the list skips it.
	const { recent, total: savedTotal } = recentSavedGames(summaries, inProgress?.id)

	const startGame = (table?: NewGameSeat[]) => navigate(`${path}/${onNewGame(table)}`)

	return (
		<div className="space-y-6">
			<GameHero name={name} color={color} about={about} />

			{summaries.length === 0 ? (
				<section className="pop flex flex-col items-center gap-3 rounded-3xl bg-card px-6 py-10 text-center">
					<Art className="animate-wiggle w-32" />
					<h2 className="text-3xl">{about.empty.title}</h2>
					<p className="max-w-xs font-bold text-muted-foreground">{about.empty.hint}</p>
					<Button size="lg" onClick={() => startGame()}>
						Start a game
					</Button>
					<GroupStartDialog gameName={name} seats={game.seats} onStart={startGame} />
				</section>
			) : (
				<div className="grid gap-4 sm:grid-cols-2">
					{inProgress && (
						<section
							className="pop flex flex-col gap-3 rounded-3xl bg-card p-5"
							aria-labelledby="continue-heading"
						>
							<div>
								<p className="text-sm font-extrabold text-muted-foreground">
									Pick up where you left off
								</p>
								<h2 id="continue-heading" className="text-2xl">
									{gameDateFormat.format(inProgress.updatedAt)}
								</h2>
								<div className="mt-1 text-sm font-extrabold">
									<StatusBadge summary={inProgress} />
								</div>
							</div>
							<MiniScoreboard summary={inProgress} lowWins={lowWins} limit={3} />
							<Button
								size="lg"
								variant="secondary"
								className="mt-auto"
								nativeButton={false}
								render={<Link to={`${path}/${inProgress.id}`} />}
							>
								Continue
							</Button>
						</section>
					)}
					<section
						className={`pop flex flex-col gap-3 rounded-3xl bg-sun p-5 ${inProgress ? '' : 'sm:col-span-2'}`}
						aria-labelledby="start-heading"
					>
						<h2 id="start-heading" className="text-2xl">
							Deal me in
						</h2>
						<Button size="lg" onClick={() => startGame()}>
							New game
						</Button>
						<GroupStartDialog gameName={name} seats={game.seats} onStart={startGame} />
						{lastTable.length > 0 && (
							<>
								<Button
									size="lg"
									variant="outline"
									onClick={() => startGame(lastTable)}
								>
									Rematch
								</Button>
								<p className="flex items-center gap-2 text-sm font-extrabold">
									<ColorDots players={lastTable} />
									<span>
										Same table: {joinNames(lastTable.map((p) => p.name))}
									</span>
								</p>
							</>
						)}
						<Art className="mt-auto hidden w-28 self-end sm:block" />
					</section>
				</div>
			)}

			<div className="grid items-start gap-4 sm:grid-cols-2">
				{summaries.length > 0 && <StatsCard stats={stats} extra={extraStats} />}
				<RulesCard
					about={about}
					color={color}
					name={name}
					howToPlayTo={game.howToPlay ? howToPlayPath(path) : undefined}
					scoreSheetTo={game.scoreSheet ? scoreSheetPath(path) : undefined}
				/>
			</div>

			{recent.length > 0 && (
				<section className="space-y-3" aria-labelledby="saved-heading">
					<div className="flex items-baseline justify-between gap-2">
						<h2 id="saved-heading" className="text-3xl">
							Saved games
						</h2>
						<p className="text-sm font-bold text-muted-foreground">Newest first</p>
					</div>
					<ul className="grid gap-4 sm:grid-cols-2">
						{recent.map((summary) => (
							<li
								key={summary.id}
								className="pop relative flex flex-col gap-3 rounded-2xl bg-card p-4"
							>
								<div className="flex items-start gap-3">
									<div className="min-w-0 flex-1 space-y-1.5">
										<Link
											to={`${path}/${summary.id}`}
											className="block font-heading text-xl tracking-wide outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-4 focus-visible:after:ring-ring/60"
										>
											{gameDateFormat.format(summary.updatedAt)}
										</Link>
										<div className="text-sm font-extrabold">
											<StatusBadge summary={summary} />
										</div>
									</div>
									<div className="relative z-10">
										<DeleteGameDialog
											createdAt={summary.createdAt}
											onDelete={() => onDeleteGame(summary.id)}
										/>
									</div>
								</div>
								<MiniScoreboard summary={summary} lowWins={lowWins} />
							</li>
						))}
					</ul>
					{savedTotal > recent.length && (
						<Button
							size="lg"
							variant="outline"
							className="w-full"
							nativeButton={false}
							render={<Link to={`${path}/games`} />}
						>
							See all {summaries.length} games
							<ArrowRightIcon strokeWidth={3} />
						</Button>
					)}
				</section>
			)}

			{children}
		</div>
	)
}

export default GameLanding
