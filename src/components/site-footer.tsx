import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { APP_VERSION } from '@/lib/build-info'
import { GAME_CATEGORIES, GAMES } from '@/lib/games'
import { SUGGEST_GAME_PATH } from '@/lib/contact'
import { HOW_TO_PLAY_INDEX_PATH } from '@/lib/how-to-play'
import { SCORE_SHEETS_INDEX_PATH } from '@/lib/score-sheet'
import { cn } from '@/lib/utils'
import ThemeToggle from '@/components/theme-toggle'

const linkClass =
	'rounded font-bold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60'

const Column = ({
	title,
	className,
	listClassName,
	children,
}: {
	title: string
	className?: string
	listClassName?: string
	children: ReactNode
}) => (
	<div className={className}>
		<h2 className="text-lg">{title}</h2>
		<ul className={cn('mt-2 space-y-1.5', listClassName)}>{children}</ul>
	</div>
)

const GameLinks = ({ category }: { category: (typeof GAME_CATEGORIES)[number]['id'] }) =>
	GAMES.filter((game) => game.category === category).map((game) => (
		<li key={game.path} className="flex items-center gap-2">
			<span
				aria-hidden="true"
				className="size-3 shrink-0 rounded-[4px] border-2 border-ink"
				style={{ background: game.color }}
			/>
			<Link to={game.path} className={linkClass}>
				{game.name}
			</Link>
		</li>
	))

/** Every game by what it's played with, the app's own pages, and the build's version. */
const SiteFooter = () => {
	const [cards, ...rest] = GAME_CATEGORIES
	return (
		<footer className="mt-6 border-t-3 border-ink bg-card print:hidden">
			<div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
				<div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
					<div className="col-span-2 sm:col-span-4">
						<p className="font-heading text-3xl">Scoreboard</p>
						<p className="mt-1 font-bold text-muted-foreground">
							Keep score, crown a winner, skip the pencil. Free, works offline,
							nothing to sign up for.
						</p>
					</div>

					<nav aria-label="Card games" className="col-span-2">
						<Column
							title="Card games"
							listClassName="columns-2 gap-6 [&>li]:mb-1.5 space-y-0"
						>
							<GameLinks category={cards.id} />
						</Column>
					</nav>

					<nav aria-label="Other games" className="space-y-6">
						{rest.map((category) => (
							<Column key={category.id} title={category.label}>
								<GameLinks category={category.id} />
							</Column>
						))}
					</nav>

					<nav aria-label="Scoreboard">
						<Column title="Scoreboard">
							<li>
								<Link to="/about" className={linkClass}>
									About
								</Link>
							</li>
							<li>
								<Link to={HOW_TO_PLAY_INDEX_PATH} className={linkClass}>
									How to play
								</Link>
							</li>
							<li>
								<Link to={SCORE_SHEETS_INDEX_PATH} className={linkClass}>
									Printable score sheets
								</Link>
							</li>
							<li>
								<Link to="/players" className={linkClass}>
									Players & groups
								</Link>
							</li>
							<li>
								<Link to="/about#install" className={linkClass}>
									Install the app
								</Link>
							</li>
							<li>
								<Link to={SUGGEST_GAME_PATH} className={linkClass}>
									Suggest a game
								</Link>
							</li>
							<li>
								<Link to="/contact" className={linkClass}>
									Contact
								</Link>
							</li>
							<li>
								<Link to="/privacy" className={linkClass}>
									Privacy & terms
								</Link>
							</li>
						</Column>
					</nav>
				</div>

				<div className="mt-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t-2 border-dashed border-foreground/30 pt-4 text-sm font-bold text-muted-foreground">
					<ThemeToggle />
					<p>
						Made for game night.{' '}
						<span className="whitespace-nowrap">Version {APP_VERSION}</span>
					</p>
				</div>
			</div>
		</footer>
	)
}

export default SiteFooter
