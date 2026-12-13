import { Route, Routes } from 'react-router'
import RootLayout from '@/components/root-layout'
import AboutPage from '@/routes/about'
import HomePage from '@/routes/home'
import NotFoundPage from '@/routes/not-found'
import NertzList from './routes/nertz/list'
import NertzDetails from './routes/nertz/details'
import Phase10List from './routes/phase10/list'
import Phase10Details from './routes/phase10/details'
import GolfList from './routes/golf/list'
import GolfDetails from './routes/golf/details'
import RoundGameList from './routes/round-game/list'
import RoundGameDetails from './routes/round-game/details'
import { ROUND_GAMES } from './lib/round-games'
import YahtzeeList from './routes/yahtzee/list'
import YahtzeeDetails from './routes/yahtzee/details'
import CribbageList from './routes/cribbage/list'
import CribbageDetails from './routes/cribbage/details'
import SpadesList from './routes/spades/list'
import SpadesDetails from './routes/spades/details'

const App = () => {
	return (
		<Routes>
			<Route element={<RootLayout />}>
				<Route index element={<HomePage />} />
				<Route path="about" element={<AboutPage />} />
				<Route path="nertz">
					<Route index element={<NertzList />} />
					<Route path={':id'} element={<NertzDetails />} />
				</Route>
				<Route path="phase10">
					<Route index element={<Phase10List />} />
					<Route path={':id'} element={<Phase10Details />} />
				</Route>
				<Route path="golf">
					<Route index element={<GolfList />} />
					<Route path={':id'} element={<GolfDetails />} />
				</Route>
				{/* Uno, Rummy, Gin Rummy and Rummikub share one set of screens. */}
				{ROUND_GAMES.map((config) => (
					<Route key={config.key} path={config.path.slice(1)}>
						<Route index element={<RoundGameList key={config.key} config={config} />} />
						<Route
							path={':id'}
							element={<RoundGameDetails key={config.key} config={config} />}
						/>
					</Route>
				))}
				<Route path="yahtzee">
					<Route index element={<YahtzeeList />} />
					<Route path={':id'} element={<YahtzeeDetails />} />
				</Route>
				<Route path="cribbage">
					<Route index element={<CribbageList />} />
					<Route path={':id'} element={<CribbageDetails />} />
				</Route>
				<Route path="spades">
					<Route index element={<SpadesList />} />
					<Route path={':id'} element={<SpadesDetails />} />
				</Route>
				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	)
}

export default App
