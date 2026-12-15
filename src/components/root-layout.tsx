import { Suspense, useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import GamesMenu from '@/components/games-menu'
import Logo from '@/components/logo'
import UpdatePrompt from '@/components/update-prompt'
import { GAMES } from '@/lib/games'
import { titleForPath } from '@/lib/seo'

const RootLayout = () => {
	const { pathname } = useLocation()

	// The build writes each page's title into its HTML; keep the tab in step as you move around.
	useEffect(() => {
		document.title = titleForPath(pathname, GAMES)
	}, [pathname])

	return (
		<div className="flex min-h-svh flex-col bg-background text-foreground">
			<header>
				<nav className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 pt-4 sm:px-6">
					<Link
						to="/"
						aria-label="Scoreboard home"
						className="group flex items-center rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						<Logo />
					</Link>
					<GamesMenu />
				</nav>
			</header>
			<main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
				{/* Each game's pages load on first visit; they're small, so show nothing meanwhile. */}
				<Suspense fallback={null}>
					<Outlet />
				</Suspense>
			</main>
			<footer className="mx-auto w-full max-w-4xl px-4 pb-6 text-sm font-bold text-muted-foreground sm:px-6">
				<Link
					to="/about"
					className="underline-offset-4 hover:text-foreground hover:underline"
				>
					About Scoreboard
				</Link>
			</footer>
			<UpdatePrompt />
		</div>
	)
}

export default RootLayout
