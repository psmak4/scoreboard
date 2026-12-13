import { Route, Routes } from 'react-router'
import RootLayout from '@/components/root-layout'
import AboutPage from '@/routes/about'
import HomePage from '@/routes/home'
import NotFoundPage from '@/routes/not-found'
import NertzList from './routes/nertz/list'
import NertzDetails from './routes/nertz/details'
import Phase10List from './routes/phase10/list'
import Phase10Details from './routes/phase10/details'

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
				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	)
}

export default App
