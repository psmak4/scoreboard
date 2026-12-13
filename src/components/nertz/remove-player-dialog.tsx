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
import { deletePlayer, type NertzPlayer } from '@/stores/nertz-store'
import { XIcon } from 'lucide-react'

type Params = {
	gameId: string
	player: NertzPlayer
}

const RemovePlayerDialog = ({ gameId, player }: Params) => {
	return (
		<Dialog>
			<DialogTrigger
				render={
					<Button variant="outline" size="icon-xs" aria-label={`Remove ${player.name}`}>
						<XIcon strokeWidth={3} />
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Remove {player.name}?</DialogTitle>
					<DialogDescription>
						{player.name} and their {player.total} points will leave this game. This
						can't be undone.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose render={<Button variant="outline">Keep them</Button>} />
					<Button variant="destructive" onClick={() => deletePlayer(player.id, gameId)}>
						Remove
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

export default RemovePlayerDialog
