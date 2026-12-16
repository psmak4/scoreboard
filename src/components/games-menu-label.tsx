import { ChevronDownIcon } from 'lucide-react'

/** "Games" and its chevron, for the real menu button and its stand-in. */
const GamesMenuLabel = () => (
	<>
		Games
		<ChevronDownIcon
			className="size-4 transition-transform in-data-popup-open:rotate-180"
			strokeWidth={3}
			aria-hidden="true"
		/>
	</>
)

export default GamesMenuLabel
