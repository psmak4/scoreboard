import { RotateCcwIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'

type Props = {
	/** The game's landing page, like "/nertz"; the new game opens under it. */
	path: string
	/** Starts the next game with the same players and rules, and returns its id. */
	onPlayAgain: () => string | undefined
	/** What carries over, shown beside the button. */
	keeps?: string
}

/** On a finished game: one tap to start the next one at the same table. */
const PlayAgain = ({
	path,
	onPlayAgain,
	keeps = 'Same players and rules, fresh scores.',
}: Props) => {
	const navigate = useNavigate()

	return (
		<div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
			<Button
				size="lg"
				onClick={() => {
					const id = onPlayAgain()
					if (id) navigate(`${path}/${id}`)
				}}
			>
				<RotateCcwIcon strokeWidth={3} aria-hidden="true" />
				Play again
			</Button>
			<p className="text-sm font-bold text-muted-foreground">{keeps}</p>
		</div>
	)
}

export default PlayAgain
