import { cn } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'

type Props = {
	name: string
	colorIndex: number
	emoji?: string
	className?: string
}

/** A round chip in the player's color with their emoji, or their first letter. */
const PlayerAvatar = ({ name, colorIndex, emoji, className }: Props) => (
	<span
		aria-hidden="true"
		className={cn(
			'grid size-10 shrink-0 place-items-center rounded-full border-3 border-ink font-heading text-xl leading-none',
			className,
		)}
		style={{ background: playerColor(colorIndex) }}
	>
		{emoji || name.trim().charAt(0).toUpperCase() || '?'}
	</span>
)

export default PlayerAvatar
