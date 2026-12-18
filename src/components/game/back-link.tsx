import { ArrowLeftIcon, BookOpenIcon } from 'lucide-react'
import { Link } from 'react-router'
import KeepAwakeToggle from '@/components/game/keep-awake-toggle'
import { GAMES } from '@/lib/games'
import { howToPlayPath } from '@/lib/how-to-play'

const linkClass =
	'inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60'

/**
 * "← All games": back to a game's saved-games list, at the top of each game's
 * page. Its row also holds a "Rules" link to the game's how-to-play guide
 * (when `to` is a game that has one), for settling arguments mid-game, and
 * the "Screen on" switch, which keeps the screen awake while the game is
 * open; pass `keepAwake={false}` where no game is.
 */
const BackLink = ({ to, keepAwake = true }: { to: string; keepAwake?: boolean }) => {
	const hasRules = GAMES.some((game) => game.path === to && game.howToPlay)
	return (
		<div className="flex flex-wrap items-center justify-between gap-2">
			<Link to={to} className={linkClass}>
				<ArrowLeftIcon className="size-4" strokeWidth={3} />
				All games
			</Link>
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
				{hasRules && (
					<Link to={howToPlayPath(to)} className={linkClass}>
						<BookOpenIcon className="size-4" strokeWidth={3} />
						Rules
					</Link>
				)}
				{keepAwake && <KeepAwakeToggle />}
			</div>
		</div>
	)
}

export default BackLink
