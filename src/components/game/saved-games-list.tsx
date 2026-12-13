import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import DeleteGameDialog from '@/components/game/delete-game-dialog'
import { TrophyIcon } from '@/components/game/icons'
import { Button } from '@/components/ui/button'
import type { BaseGame } from '@/lib/game-store'
import { playerColor } from '@/lib/player-colors'

const dateFormat = new Intl.DateTimeFormat(undefined, {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
})

/** A colored name chip under a saved game: a player, or a team. */
export type GameChip = { id: string; name: string; colorIndex: number }

type SavedGamesListProps<G extends BaseGame> = {
	title: string
	/** The game's base path, like "/nertz"; each game opens at `${path}/${id}`. */
	path: string
	/** The picture on the empty state, with `className="animate-wiggle w-32"`. */
	art: ReactNode
	/** One line under "No games yet". */
	emptyHint: string
	games: Map<string, G>
	/** Starts a game and returns its id. */
	onNewGame: () => string
	onDeleteGame: (id: string) => void
	/** The badges under a game's date: who won, or how far along it is. */
	status: (game: G) => ReactNode
	/** The colored names under a game. */
	chips: (game: G) => GameChip[]
	/** What the chips are, for screen readers. */
	chipsLabel?: string
}

/** A game's saved games, newest first, with a button to start another. */
const SavedGamesList = <G extends BaseGame>({
	title,
	path,
	art,
	emptyHint,
	games,
	onNewGame,
	onDeleteGame,
	status,
	chips,
	chipsLabel = 'Players',
}: SavedGamesListProps<G>) => {
	const navigate = useNavigate()

	const handleStartNewGameClick = () => {
		const newGameId = onNewGame()

		navigate(`${path}/${newGameId}`)
	}

	const sortedGames = [...games.values()].sort(
		(a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
	)

	return (
		<section className="space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-5xl">{title}</h1>
					<p className="mt-1 font-bold text-muted-foreground">
						Your saved games, newest first.
					</p>
				</div>
				<Button size="lg" onClick={handleStartNewGameClick}>
					New game
				</Button>
			</div>

			{sortedGames.length === 0 ? (
				<div className="pop flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-10 text-center">
					{art}
					<h2 className="text-3xl">No games yet</h2>
					<p className="max-w-xs font-bold text-muted-foreground">{emptyHint}</p>
					<Button size="lg" variant="secondary" onClick={handleStartNewGameClick}>
						Start a game
					</Button>
				</div>
			) : (
				<ul className="grid gap-4 sm:grid-cols-2">
					{sortedGames.map((game) => {
						const gameChips = chips(game)

						return (
							<li
								key={game.id}
								className="pop relative flex items-start gap-3 rounded-2xl bg-white p-4 transition-transform has-[a:hover]:-translate-y-0.5"
							>
								<div className="min-w-0 flex-1 space-y-2">
									<Link
										to={`${path}/${game.id}`}
										className="block font-heading text-xl tracking-wide outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-4 focus-visible:after:ring-ring/60"
									>
										{dateFormat.format(game.createdAt)}
									</Link>
									<div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
										{status(game)}
									</div>
									{gameChips.length > 0 ? (
										<ul
											className="flex flex-wrap gap-1.5"
											aria-label={chipsLabel}
										>
											{gameChips.map((chip) => (
												<li
													key={chip.id}
													className="rounded-full border-2 border-ink px-2 py-0.5 text-xs font-extrabold"
													style={{
														background: playerColor(chip.colorIndex),
													}}
												>
													{chip.name}
												</li>
											))}
										</ul>
									) : (
										<p className="text-sm font-bold text-muted-foreground">
											No players yet
										</p>
									)}
								</div>
								<div className="relative z-10">
									<DeleteGameDialog
										createdAt={game.createdAt}
										onDelete={() => onDeleteGame(game.id)}
									/>
								</div>
							</li>
						)
					})}
				</ul>
			)}
		</section>
	)
}

/** The trophy badge on a finished game. */
export const WonBadge = ({ children }: { children: ReactNode }) => (
	<span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sun px-2.5 py-0.5">
		<TrophyIcon className="size-4" />
		{children}
	</span>
)

/** How far along a game is, like "Round 3 played". `highlight` makes it sun yellow. */
export const ProgressBadge = ({
	children,
	highlight = false,
}: {
	children: ReactNode
	highlight?: boolean
}) => (
	<span
		className={`rounded-full border-2 border-ink ${highlight ? 'bg-sun' : 'bg-butter'} px-2.5 py-0.5`}
	>
		{children}
	</span>
)

/** A quieter note after the badges, like who's leading. */
export const StatusNote = ({
	children,
	tabular = false,
}: {
	children: ReactNode
	tabular?: boolean
}) => (
	<span className={tabular ? 'text-muted-foreground tabular-nums' : 'text-muted-foreground'}>
		{children}
	</span>
)

export default SavedGamesList
