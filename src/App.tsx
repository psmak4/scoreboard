import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import RootLayout from '@/components/root-layout'
import { GAMES, type GameEntry } from '@/lib/games'
import HowToPlayIndexPage from '@/routes/how-to-play-index'
import AboutPage from '@/routes/about'
import ContactPage from '@/routes/contact'
import HomePage from '@/routes/home'
import NotFoundPage from '@/routes/not-found'
import PrivacyPage from '@/routes/privacy'
import ScoreSheetsIndexPage from '@/routes/score-sheets-index'

const PlayersPage = lazy(() => import('@/routes/players'))

/** Each game's how-to-play page: the shared page and that game's rules, loaded together when opened. */
const HOW_TO_PLAY_PAGES = new Map(
	GAMES.filter((game): game is GameEntry & Required<Pick<GameEntry, 'howToPlay'>> =>
		Boolean(game.howToPlay),
	).map((game) => [
		game.path,
		lazy(async () => {
			const [{ default: HowToPlayPage }, rules] = await Promise.all([
				import('@/routes/how-to-play'),
				game.howToPlay(),
			])
			return { default: () => <HowToPlayPage game={game} rules={rules} /> }
		}),
	]),
)

/** Each game's printable score sheet: the shared page and that game's sheet, loaded together when opened. */
const SCORE_SHEET_PAGES = new Map(
	GAMES.filter((game): game is GameEntry & Required<Pick<GameEntry, 'scoreSheet'>> =>
		Boolean(game.scoreSheet),
	).map((game) => [
		game.path,
		lazy(async () => {
			const [{ default: ScoreSheetPage }, sheet] = await Promise.all([
				import('@/routes/score-sheet'),
				game.scoreSheet(),
			])
			return { default: () => <ScoreSheetPage game={game} sheet={sheet} /> }
		}),
	]),
)

const App = () => {
	return (
		<Routes>
			<Route element={<RootLayout />}>
				<Route index element={<HomePage />} />
				<Route path="about" element={<AboutPage />} />
				<Route path="players" element={<PlayersPage />} />
				<Route path="privacy" element={<PrivacyPage />} />
				<Route path="contact" element={<ContactPage />} />
				<Route path="how-to-play" element={<HowToPlayIndexPage />} />
				<Route path="score-sheets" element={<ScoreSheetsIndexPage />} />
				{GAMES.map((game) => {
					const { path, List, Details } = game
					const HowToPlay = HOW_TO_PLAY_PAGES.get(path)
					const ScoreSheet = SCORE_SHEET_PAGES.get(path)
					return (
						<Route key={path} path={path.slice(1)}>
							<Route index element={<List game={game} />} />
							{/* A static segment, so it wins over :id (game ids are UUIDs). */}
							<Route path="games" element={<List game={game} view="history" />} />
							{HowToPlay && <Route path="how-to-play" element={<HowToPlay />} />}
							{ScoreSheet && <Route path="score-sheet" element={<ScoreSheet />} />}
							<Route path=":id" element={<Details />} />
						</Route>
					)
				})}
				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	)
}

export default App
