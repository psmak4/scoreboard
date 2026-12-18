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
import { cn, parseNumberInput } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	MAX_PEG_POINTS,
	MIN_PEG_POINTS,
	deletePeg,
	editPeg,
	type CribbageGame,
	type CribbagePeg,
} from '@/stores/cribbage-store'
import { useState, type ChangeEvent, type ReactNode, type SubmitEvent } from 'react'

type Params = {
	game: CribbageGame
	peg: CribbagePeg
	/** What the history row shows; tapping it opens the dialog. */
	children: ReactNode
}

/** Fixes a peg move: change the points or who scored them, or delete it. */
const EditPegDialog = ({ game, peg, children }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [playerId, setPlayerId] = useState<string>(peg.playerId)
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			editPeg(peg.id, parseNumberInput(value), playerId, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleDelete = () => {
		if (!confirmDelete) {
			setConfirmDelete(true)
			return
		}
		deletePeg(peg.id, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(peg.points))
			setPlayerId(peg.playerId)
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<button
						type="button"
						className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left outline-none hover:bg-background focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						{children}
					</button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Fix this score</DialogTitle>
						<DialogDescription>
							Change the points or who got them, or delete it if it shouldn't count.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<div
							className="flex flex-wrap gap-2"
							role="radiogroup"
							aria-label="Who scored"
						>
							{game.players.map((player) => (
								<button
									key={player.id}
									type="button"
									role="radio"
									aria-checked={player.id === playerId}
									onClick={() => {
										setPlayerId(player.id)
										setError('')
									}}
									className={cn(
										'cursor-pointer rounded-full border-2 border-ink px-3 py-1 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
										player.id === playerId
											? 'shadow-[2px_2px_0_var(--ink)]'
											: 'bg-card text-foreground/70',
									)}
									style={
										player.id === playerId
											? { background: playerColor(player.colorIndex) }
											: undefined
									}
								>
									{player.name}
								</button>
							))}
						</div>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="edit-points">Points</Label>
							<Input
								id="edit-points"
								name="edit-points"
								type="number"
								inputMode="numeric"
								min={MIN_PEG_POINTS}
								max={MAX_PEG_POINTS}
								step={1}
								autoComplete="off"
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'edit-points-error' : undefined}
							/>
							<FieldError id="edit-points-error">{error}</FieldError>
						</Field>
					</FieldGroup>
					<DialogFooter className="sm:justify-between">
						<Button type="button" variant="destructive" onClick={handleDelete}>
							{confirmDelete ? 'Yes, delete it' : 'Delete'}
						</Button>
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">Save</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default EditPegDialog
