import { Link } from 'react-router'
import { ScoreSheetArt } from '@/components/about/art'
import PageHero from '@/components/about/page-hero'
import GameTile from '@/components/game-tile'
import { GAME_CATEGORIES, GAMES } from '@/lib/games'
import { scoreSheetPath } from '@/lib/score-sheet'

/** /score-sheets: every game's printable score sheet, by what it's played with. */
const ScoreSheetsIndexPage = () => {
	const sheets = GAMES.filter((game) => game.scoreSheet)
	return (
		<div className="space-y-6">
			<PageHero
				title="Printable score sheets"
				tagline="Free one-page score sheets with the scoring rules printed right on them."
				facts={[`${sheets.length} sheets`, 'Letter or A4', 'Save as PDF']}
				color="var(--mint)"
				Art={ScoreSheetArt}
			/>

			{GAME_CATEGORIES.map((category) => {
				const games = sheets.filter((game) => game.category === category.id)
				if (games.length === 0) return null
				return (
					<section
						key={category.id}
						className="space-y-3"
						aria-labelledby={`${category.id}-heading`}
					>
						<h2 id={`${category.id}-heading`} className="text-3xl">
							{category.id === 'cards'
								? 'Card games'
								: category.id === 'other'
									? 'Any other game'
									: category.label}
						</h2>
						<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
							{games.map((game) => (
								<li key={game.path} className="grid">
									<GameTile
										game={game}
										to={scoreSheetPath(game.path)}
										label={`${game.name} score sheet`}
									/>
								</li>
							))}
						</ul>
					</section>
				)
			})}

			<p className="font-bold text-muted-foreground">
				Every sheet has a QR code that opens the game’s score keeper, so the table can
				switch to a phone any time. Or skip the paper and{' '}
				<Link to="/" className="underline underline-offset-4">
					keep score on Scoreboard
				</Link>
				.
			</p>
		</div>
	)
}

export default ScoreSheetsIndexPage
