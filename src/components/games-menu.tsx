import { Menu } from '@base-ui/react/menu'
import { ArrowRightIcon, ChevronDownIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { GAME_CATEGORIES, GAMES } from '@/lib/games'
import { cn } from '@/lib/utils'

const GamesMenu = () => {
	const { pathname } = useLocation()
	const isOnGame = GAMES.some((g) => pathname === g.path || pathname.startsWith(`${g.path}/`))

	return (
		<Menu.Root>
			<Menu.Trigger
				className={cn(
					'inline-flex cursor-pointer items-center gap-1 rounded-xl border-3 px-2 py-1.5 text-base sm:px-3 font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60 data-popup-open:border-ink data-popup-open:bg-white data-popup-open:shadow-[3px_3px_0_var(--ink)]',
					isOnGame
						? 'border-ink bg-sun shadow-[3px_3px_0_var(--ink)]'
						: 'border-transparent hover:bg-ink/8',
				)}
			>
				Games
				<ChevronDownIcon
					className="size-4 transition-transform in-data-popup-open:rotate-180"
					strokeWidth={3}
					aria-hidden="true"
				/>
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner sideOffset={8} align="end" className="z-50 outline-none">
					<Menu.Popup className="max-h-(--available-height) min-w-48 overflow-y-auto overscroll-contain sm:min-w-96 origin-(--transform-origin) rounded-2xl border-3 border-ink bg-white p-1.5 shadow-[4px_4px_0_var(--ink)] outline-none transition-[transform,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
						{GAME_CATEGORIES.map((category) => (
							<Menu.Group key={category.id} className="not-first:mt-1.5">
								<Menu.GroupLabel className="px-3 pt-1.5 pb-1 text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
									{category.label}
								</Menu.GroupLabel>
								<div className="grid sm:grid-cols-2">
									{GAMES.filter((game) => game.category === category.id).map(
										(game) => {
											const isActive =
												pathname === game.path ||
												pathname.startsWith(`${game.path}/`)
											return (
												<Menu.LinkItem
													key={game.path}
													render={<Link to={game.path} />}
													closeOnClick
													aria-current={isActive ? 'page' : undefined}
													className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-base font-extrabold outline-none select-none data-highlighted:bg-butter aria-[current=page]:bg-sun"
												>
													<span
														aria-hidden="true"
														className="size-4 shrink-0 rounded-md border-2 border-ink"
														style={{ background: game.color }}
													/>
													{game.name}
												</Menu.LinkItem>
											)
										},
									)}
								</div>
							</Menu.Group>
						))}
						<Menu.Separator className="mx-2 my-1.5 h-0.5 bg-ink/15" />
						<Menu.LinkItem
							render={<Link to="/" />}
							closeOnClick
							className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-base font-extrabold outline-none select-none data-highlighted:bg-butter"
						>
							All games
							<ArrowRightIcon className="size-4" strokeWidth={3} aria-hidden="true" />
						</Menu.LinkItem>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	)
}

export default GamesMenu
