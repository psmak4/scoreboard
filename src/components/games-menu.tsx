import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import GamesMenuLabel from '@/components/games-menu-label'
import { gamesMenuTriggerClass, isOnGamePage } from '@/lib/games-menu'

const loadPopup = () => import('@/components/games-menu-popup')
const GamesMenuPopup = lazy(loadPopup)

/** Runs `work` once the page has settled, so it doesn't compete with the first paint. */
const whenIdle = (work: () => void) => {
	if (typeof requestIdleCallback === 'function') {
		const id = requestIdleCallback(work, { timeout: 2000 })
		return () => cancelIdleCallback(id)
	}
	const id = setTimeout(work, 300)
	return () => clearTimeout(id)
}

/**
 * The header's Games button. The dropdown itself (Base UI's menu and its
 * positioning code, about an eighth of the app's JavaScript) loads separately
 * once the page is idle, so first loads are lighter. Until then a plain
 * button stands in with the same look; tapping it loads the menu and opens it.
 */
const GamesMenu = () => {
	const { pathname } = useLocation()
	const [loaded, setLoaded] = useState(false)
	const [openOnLoad, setOpenOnLoad] = useState(false)

	useEffect(
		() =>
			whenIdle(() => {
				void loadPopup().then(() => setLoaded(true))
			}),
		[],
	)

	const standIn = (
		<button
			type="button"
			aria-haspopup="menu"
			aria-expanded={false}
			className={gamesMenuTriggerClass(isOnGamePage(pathname))}
			onClick={() => {
				setOpenOnLoad(true)
				void loadPopup().then(() => setLoaded(true))
			}}
		>
			<GamesMenuLabel />
		</button>
	)

	if (!loaded) return standIn
	return (
		<Suspense fallback={standIn}>
			<GamesMenuPopup defaultOpen={openOnLoad} />
		</Suspense>
	)
}

export default GamesMenu
