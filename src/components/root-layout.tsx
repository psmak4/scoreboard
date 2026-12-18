import { UsersIcon } from 'lucide-react'
import { Suspense, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import ErrorBoundary from '@/components/error-boundary'
import ErrorScreen from '@/components/error-screen'
import GamesMenu from '@/components/games-menu'
import Logo from '@/components/logo'
import PageLoading from '@/components/page-loading'
import RevealPrerender from '@/components/reveal-prerender'
import SaveWarning from '@/components/save-warning'
import ScrollManager from '@/components/scroll-manager'
import SiteFooter from '@/components/site-footer'
import UpdatePrompt from '@/components/update-prompt'
import { gameFromPath, track } from '@/lib/analytics'
import { GAMES } from '@/lib/games'
import { rawGameData, savedDataForPath } from '@/lib/raw-game-data'
import { isSheetScan } from '@/lib/score-sheet'
import { titleForPath } from '@/lib/seo'
import { cn } from '@/lib/utils'

/** The error screen for the current page, offering its saved data (one game's, if it's a game). */
const PageError = ({ error }: { error: unknown }) => {
	const { pathname } = useLocation()
	const saved = savedDataForPath(pathname, GAMES)
	const data = saved && rawGameData(saved.storageKey, saved.gameId)
	return (
		<>
			<ErrorScreen error={error} data={data} />
			<RevealPrerender />
		</>
	)
}

const RootLayout = () => {
	const { pathname, search } = useLocation()
	const navigate = useNavigate()

	// The build writes each page's title into its HTML; keep the tab in step as you move around.
	useEffect(() => {
		document.title = titleForPath(pathname, GAMES)
		track('$pageview')
	}, [pathname])

	// Opened from a printed score sheet's QR code: count it, then tidy the address.
	useEffect(() => {
		if (!isSheetScan(search)) return
		track('score_sheet_scanned', { game: gameFromPath(pathname) })
		void navigate(pathname, { replace: true })
	}, [pathname, search, navigate])

	return (
		<div className="flex min-h-svh flex-col bg-background text-foreground print:min-h-0 print:bg-white">
			<header className="print:hidden">
				<nav className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 pt-4 sm:gap-4 sm:px-6">
					<Link
						to="/"
						aria-label="Scoreboard home"
						className="group flex items-center rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						<Logo />
					</Link>
					<div className="flex items-center gap-1 sm:gap-2">
						<NavLink
							to="/players"
							className={({ isActive }) =>
								cn(
									'inline-flex items-center rounded-xl border-3 px-2 py-1.5 text-base sm:px-3 font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
									isActive
										? 'border-ink bg-sun shadow-[3px_3px_0_var(--ink)]'
										: 'border-transparent hover:bg-foreground/8',
								)
							}
							aria-label="Players"
						>
							<UsersIcon
								className="size-5 min-[380px]:hidden"
								strokeWidth={2.5}
								aria-hidden="true"
							/>
							<span className="max-[379px]:hidden">Players</span>
						</NavLink>
						<GamesMenu />
					</div>
				</nav>
			</header>
			<SaveWarning />
			<main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10 print:max-w-none print:p-0">
				{/* A crash shows an error screen for this page only; moving to another page starts fresh. */}
				<ErrorBoundary key={pathname} fallback={(error) => <PageError error={error} />}>
					{/* Each game's pages load on first visit. */}
					<Suspense fallback={<PageLoading />}>
						<Outlet />
						{/* Mounts with the page itself, once its code has loaded. */}
						<RevealPrerender />
					</Suspense>
				</ErrorBoundary>
			</main>
			<SiteFooter />
			<ScrollManager />
			<UpdatePrompt />
		</div>
	)
}

export default RootLayout
