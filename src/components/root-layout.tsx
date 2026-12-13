import { Link, NavLink, Outlet } from 'react-router'
import { cn } from '@/lib/utils'

const links = [
	{ to: '/', label: 'Games', end: true },
	{ to: '/nertz', label: 'Nertz', end: false },
]

const RootLayout = () => {
	return (
		<div className="flex min-h-svh flex-col bg-background text-foreground">
			<header>
				<nav className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 pt-4 sm:px-6">
					<Link
						to="/"
						className="group flex items-center gap-2 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						<span
							aria-hidden="true"
							className="grid size-9 -rotate-8 place-items-center rounded-[10px] border-3 border-ink bg-tomato font-heading text-xl text-ink transition-transform group-hover:rotate-6"
						>
							S
						</span>
						<span className="font-heading text-2xl tracking-wide">Scoreboard</span>
					</Link>
					<div className="flex items-center gap-1.5">
						{links.map(({ to, label, end }) => (
							<NavLink
								key={to}
								to={to}
								end={end}
								className={({ isActive }) =>
									cn(
										'rounded-xl border-3 px-3 py-1.5 text-base font-extrabold outline-none transition-colors focus-visible:ring-4 focus-visible:ring-ring/60',
										isActive
											? 'border-ink bg-sun shadow-[3px_3px_0_var(--ink)]'
											: 'border-transparent hover:bg-ink/8',
									)
								}
							>
								{label}
							</NavLink>
						))}
					</div>
				</nav>
			</header>
			<main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
				<Outlet />
			</main>
			<footer className="mx-auto w-full max-w-4xl px-4 pb-6 text-sm font-bold text-muted-foreground sm:px-6">
				<Link
					to="/about"
					className="underline-offset-4 hover:text-foreground hover:underline"
				>
					About Scoreboard
				</Link>
			</footer>
		</div>
	)
}

export default RootLayout
