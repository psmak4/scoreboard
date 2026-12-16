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
import { XIcon } from 'lucide-react'

type Params = {
	name: string
	/** What leaves the game with them, e.g. "their 42 points". */
	losing: string
	/** Anything else removing them changes, as a sentence. */
	note?: string
	onRemove: () => void
}

const RemovePlayerDialog = ({ name, losing, note, onRemove }: Params) => {
	return (
		<Dialog>
			<DialogTrigger
				render={
					<Button variant="outline" size="icon-xs" aria-label={`Remove ${name}`}>
						<XIcon strokeWidth={3} />
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Remove {name}?</DialogTitle>
					<DialogDescription>
						{name} and {losing} will leave this game.{note ? ` ${note}` : ''} This can't
						be undone.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose render={<Button variant="outline">Keep them</Button>} />
					<Button variant="destructive" onClick={onRemove}>
						Remove
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

export default RemovePlayerDialog
