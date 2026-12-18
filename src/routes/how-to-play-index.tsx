import { Link } from 'react-router'
import { RuleBookArt } from '@/components/about/art'
import PageHero from '@/components/about/page-hero'
import GameTile from '@/components/game-tile'
import { GAME_CATEGORIES, GAMES } from '@/lib/games'
import { howToPlayPath } from '@/lib/how-to-play'

/** /how-to-play: every game's rules guide, by what it's played with. */
const HowToPlayIndexPage = () => {
	const guides = GAMES.filter((game) => game.howToPlay)
	return (
		<div className="space-y-6">
			<PageHero
				title="How to play"
				tagline="New to a game, or settling an argument? Plain-English rules for every game we keep score for."
				facts={[`${guides.length} games`, 'Setup to scoring', 'Popular variations']}
				color="var(--sky)"
				Art={RuleBookArt}
			/>

			{GAME_CATEGORIES.map((category) => {
				const games = guides.filter((game) => game.category === category.id)
				if (games.length === 0) return null
				return (
					<section
						key={category.id}
						className="space-y-3"
						aria-labelledby={`${category.id}-heading`}
					>
						<h2 id={`${category.id}-heading`} className="text-3xl">
							{category.id === 'cards' ? 'Card games' : category.label}
						</h2>
						<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
							{games.map((game) => (
								<li key={game.path} className="grid">
									<GameTile
										game={game}
										to={howToPlayPath(game.path)}
										label={`How to play ${game.name}`}
									/>
								</li>
							))}
						</ul>
					</section>
				)
			})}

			<p className="font-bold text-muted-foreground">
				Playing something else? The{' '}
				<Link to="/wild-card" className="underline underline-offset-4">
					Wild Card score pad
				</Link>{' '}
				keeps score for any game.
			</p>
		</div>
	)
}

export default HowToPlayIndexPage
