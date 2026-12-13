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
import { Field, FieldError, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { UserPlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	/** Adds the player; throws an Error whose message is shown if the name isn't allowed. */
	onAdd: (name: string) => void
	className?: string
}

const AddPlayerDialog = ({ onAdd, className }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [name, setName] = useState<string>('')
	const [error, setError] = useState<string>('')

	const handleNameChange = (e: ChangeEvent<HTMLInputElement>) => {
		e.preventDefault()

		setName(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			onAdd(name)
			setName('')
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (!open) {
			setName('')
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" className={className} onClick={() => setIsOpen(true)}>
						<UserPlusIcon />
						Add player
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>New player</DialogTitle>
						<DialogDescription>Who's joining the table?</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="name">Name</Label>
							<Input
								id="name"
								name="name"
								autoComplete="off"
								value={name}
								onChange={handleNameChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'name-error' : undefined}
							/>
							<FieldError id="name-error">{error}</FieldError>
						</Field>
					</FieldGroup>
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Add to game</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default AddPlayerDialog
