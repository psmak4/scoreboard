import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import { playerColor } from '@/lib/player-colors'
import { setTiebreakWinner, type Phase10Player } from '@/stores/phase10-store'
import { useState } from 'react'

type Params = {
	gameId: string
	tied: Phase10Player[]
}

/** Records who went out first when tied players replayed phase 10. */
const TiebreakDialog = ({ gameId, tied }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)

	const handlePick = (playerId: string) => {
		setTiebreakWinner(playerId, gameId)
		setIsOpen(false)
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={<Button variant="outline">Record the replay</Button>} />
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Who went out first?</DialogTitle>
					<DialogDescription>
						The tied players replayed phase 10. The first one to go out wins.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3">
					{tied.map((player) => (
						<button
							key={player.id}
							type="button"
							onClick={() => handlePick(player.id)}
							className="pop flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-3 text-left text-lg font-black outline-none active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--ink)] focus-visible:ring-4 focus-visible:ring-ring/60"
							style={{ background: playerColor(player.colorIndex) }}
						>
							{player.name}
						</button>
					))}
				</div>
				<DialogFooter>
					<DialogClose render={<Button variant="outline">Cancel</Button>} />
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

export default TiebreakDialog
