import { ArrowLeftIcon } from 'lucide-react'
import { Link } from 'react-router'
import KeepAwakeToggle from '@/components/game/keep-awake-toggle'

/**
 * "← All games": back to a game's saved-games list, at the top of each game's
 * page. Its row also holds the "Screen on" switch, which keeps the screen
 * awake while the game is open; pass `keepAwake={false}` where no game is.
 */
const BackLink = ({ to, keepAwake = true }: { to: string; keepAwake?: boolean }) => (
	<div className="flex flex-wrap items-center justify-between gap-2">
		<Link
			to={to}
			className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
		>
			<ArrowLeftIcon className="size-4" strokeWidth={3} />
			All games
		</Link>
		{keepAwake && <KeepAwakeToggle />}
	</div>
)

export default BackLink
