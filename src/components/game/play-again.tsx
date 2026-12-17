import { RotateCcwIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import ShareResult from '@/components/game/share-result'
import { gameFromPath, track } from '@/lib/analytics'
import type { GameSummary } from '@/lib/game-summary'

type Props = {
	/** The game's landing page, like "/nertz"; the new game opens under it. */
	path: string
	/** Starts the next game with the same players and rules, and returns its id. */
	onPlayAgain: () => string | undefined
	/** What carries over, shown beside the button. */
	keeps?: string
	/** The finished game, for the Share button beside Play again. */
	summary: GameSummary
}

/** On a finished game: one tap to start the next one at the same table, or to share the result. */
const PlayAgain = ({
	path,
	onPlayAgain,
	keeps = 'Same players and rules, fresh scores.',
	summary,
}: Props) => {
	const navigate = useNavigate()

	return (
		<div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
			<div className="flex flex-wrap gap-3">
				<Button
					size="lg"
					onClick={() => {
						const id = onPlayAgain()
						if (id) track('play_again', { game: gameFromPath(path) })
						if (id) navigate(`${path}/${id}`)
					}}
				>
					<RotateCcwIcon strokeWidth={3} aria-hidden="true" />
					Play again
				</Button>
				<ShareResult path={path} summary={summary} />
			</div>
			<p className="text-sm font-bold text-muted-foreground">{keeps}</p>
		</div>
	)
}

export default PlayAgain
