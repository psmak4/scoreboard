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
				{GAMES.map((game) => {
					const { path, List, Details } = game
					const HowToPlay = HOW_TO_PLAY_PAGES.get(path)
					return (
						<Route key={path} path={path.slice(1)}>
							<Route index element={<List game={game} />} />
							{/* A static segment, so it wins over :id (game ids are UUIDs). */}
							<Route path="games" element={<List game={game} view="history" />} />
							{HowToPlay && <Route path="how-to-play" element={<HowToPlay />} />}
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
