import { Link } from 'react-router'
import type { GameEntry } from '@/lib/games'
import { cn } from '@/lib/utils'

/** Focus ring and the press-in on tap that every big link card shares. No hover motion. */
export const pressIn =
	'outline-none transition-[transform,box-shadow] duration-100 focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-x-1 active:translate-y-1'

/** A small tile for one game: its color, its picture and its name, linking to its page. */
const GameTile = ({
	game,
	className,
	to = game.path,
	label = `Play ${game.name}`,
}: {
	game: GameEntry
	className?: string
	/** Where it links; its landing page unless given. */
	to?: string
	/** Its accessible name; "Play <name>" unless given. */
	label?: string
}) => {
	const { Art } = game
	return (
		<Link
			to={to}
			aria-label={label}
			className={cn(
				'pop relative flex min-h-28 flex-col justify-end overflow-hidden rounded-2xl p-3 sm:min-h-32 active:shadow-[1px_1px_0_var(--ink)]',
				pressIn,
				className,
			)}
			style={{ background: game.color }}
		>
			<Art className="absolute -top-1 -right-3 w-20 rotate-6 sm:w-24" />
			<span className="relative font-heading text-xl leading-tight sm:text-2xl">
				{game.name}
			</span>
		</Link>
	)
}

export default GameTile
