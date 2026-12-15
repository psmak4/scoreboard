import { GAMES, type GameEntry } from '@/lib/games'
import { useId } from 'react'
import { Link } from 'react-router'

const GameCard = ({ game }: { game: GameEntry }) => {
	const gameCount = game.useSavedCount()
	const { Art } = game
	const id = useId()

	return (
		<Link
			to={game.path}
			aria-label={`Play ${game.name}`}
			aria-describedby={`${id}-blurb ${id}-count`}
			className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl p-5 shadow-[6px_6px_0_var(--ink)] outline-none transition-[transform,box-shadow] duration-100 focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)]"
			style={{ background: game.color }}
		>
			<Art className="absolute -top-2 -right-4 w-36 rotate-6" />
			<div className="pr-28">
				<h2 className="text-4xl">{game.name}</h2>
				<p id={`${id}-blurb`} className="mt-1 font-bold">
					{game.blurb}
				</p>
			</div>
			<div className="mt-auto flex items-center justify-between gap-3">
				<span
					id={`${id}-count`}
					className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold"
				>
					{gameCount === 0
						? 'No games yet'
						: `${gameCount} saved ${gameCount === 1 ? 'game' : 'games'}`}
				</span>
				{/* Looks like a button, but the whole card is the link. */}
				<span
					aria-hidden="true"
					className="inline-flex h-14 items-center rounded-2xl border-3 border-ink bg-ink px-6 font-heading text-xl tracking-wide text-sun shadow-[4px_4px_0_var(--ink)]"
				>
					Play
				</span>
			</div>
		</Link>
	)
}

const HomePage = () => {
	return (
		<section className="space-y-6">
			<div>
				<h1 className="text-4xl sm:text-5xl">Pick a game</h1>
				<p className="mt-1 text-lg font-bold text-muted-foreground">
					Keep score, crown a winner, skip the pencil.
				</p>
			</div>

			<div className="grid gap-5 sm:grid-cols-2">
				{GAMES.map((game) => (
					<GameCard key={game.path} game={game} />
				))}

				<article className="flex min-h-48 flex-col items-center justify-center gap-1 rounded-3xl border-3 border-dashed border-ink/40 p-5 text-center">
					<h2 className="text-2xl text-ink/70">More games soon</h2>
					<p className="font-bold text-muted-foreground">
						Got a favorite? Shuffle it in later.
					</p>
				</article>
			</div>
		</section>
	)
}

export default HomePage
