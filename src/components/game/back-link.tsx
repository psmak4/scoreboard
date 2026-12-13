import { ArrowLeftIcon } from 'lucide-react'
import { Link } from 'react-router'

/** "← All games": back to a game's saved-games list. */
const BackLink = ({ to }: { to: string }) => (
	<Link
		to={to}
		className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<ArrowLeftIcon className="size-4" strokeWidth={3} />
		All games
	</Link>
)

export default BackLink
