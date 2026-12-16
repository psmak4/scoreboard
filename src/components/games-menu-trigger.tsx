import { ChevronDownIcon } from 'lucide-react'
import { GAMES } from '@/lib/games'
import { cn } from '@/lib/utils'

/** True on a game's landing page or one of its games. */
export const isOnGamePage = (pathname: string) =>
	GAMES.some((g) => pathname === g.path || pathname.startsWith(`${g.path}/`))

/** The Games button's look, shared by the real menu and the stand-in shown while it loads. */
export const gamesMenuTriggerClass = (isOnGame: boolean) =>
	cn(
		'inline-flex cursor-pointer items-center gap-1 rounded-xl border-3 px-2 py-1.5 text-base sm:px-3 font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60 data-popup-open:border-ink data-popup-open:bg-white data-popup-open:shadow-[3px_3px_0_var(--ink)]',
		isOnGame
			? 'border-ink bg-sun shadow-[3px_3px_0_var(--ink)]'
			: 'border-transparent hover:bg-ink/8',
	)

export const GamesMenuLabel = () => (
	<>
		Games
		<ChevronDownIcon
			className="size-4 transition-transform in-data-popup-open:rotate-180"
			strokeWidth={3}
			aria-hidden="true"
		/>
	</>
)
