import { Button } from '@/components/ui/button'
import { GAMES, type GameEntry } from '@/lib/games'
import { Link } from 'react-router'

const GameCard = ({ game }: { game: GameEntry }) => {
	const gameCount = game.useSavedCount()
	const { Art } = game

	return (
		<article
			className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl p-5 shadow-[6px_6px_0_var(--ink)]"
			style={{ background: game.color }}
		>
			<Art className="absolute -top-2 -right-4 w-36 rotate-6" />
			<div className="pr-28">
				<h2 className="text-4xl">{game.name}</h2>
				<p className="mt-1 font-bold">{game.blurb}</p>
			</div>
			<div className="mt-auto flex items-center justify-between gap-3">
				<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
					{gameCount === 0
						? 'No games yet'
						: `${gameCount} saved ${gameCount === 1 ? 'game' : 'games'}`}
				</span>
				<Button size="lg" nativeButton={false} render={<Link to={game.path} />}>
					Play
				</Button>
			</div>
		</article>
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
