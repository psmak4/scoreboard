import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import RootLayout from '@/components/root-layout'
import { GAMES } from '@/lib/games'
import AboutPage from '@/routes/about'
import ContactPage from '@/routes/contact'
import HomePage from '@/routes/home'
import NotFoundPage from '@/routes/not-found'
import PrivacyPage from '@/routes/privacy'

const PlayersPage = lazy(() => import('@/routes/players'))

const App = () => {
	return (
		<Routes>
			<Route element={<RootLayout />}>
				<Route index element={<HomePage />} />
				<Route path="about" element={<AboutPage />} />
				<Route path="players" element={<PlayersPage />} />
				<Route path="privacy" element={<PrivacyPage />} />
				<Route path="contact" element={<ContactPage />} />
				{GAMES.map((game) => {
					const { path, List, Details } = game
					return (
						<Route key={path} path={path.slice(1)}>
							<Route index element={<List game={game} />} />
							{/* A static segment, so it wins over :id (game ids are UUIDs). */}
							<Route path="games" element={<List game={game} view="history" />} />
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
