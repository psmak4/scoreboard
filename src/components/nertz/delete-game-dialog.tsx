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
import { Trash2Icon } from 'lucide-react'
import { deleteGame, type NertzGame } from '@/stores/nertz-store'

type Params = {
	game: NertzGame
}

const DeleteGameDialog = ({ game }: Params) => {
	const startedAt = game.createdAt.toLocaleString()

	return (
		<Dialog>
			<DialogTrigger
				render={
					<Button
						variant="outline"
						size="icon-sm"
						aria-label={`Delete game from ${startedAt}`}
					>
						<Trash2Icon />
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Delete this game?</DialogTitle>
					<DialogDescription>
						The game from {startedAt} and all its scores will be removed. This can't be
						undone.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose render={<Button variant="outline">Cancel</Button>} />
					<Button variant="destructive" onClick={() => deleteGame(game.id)}>
						Delete Game
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

export default DeleteGameDialog
