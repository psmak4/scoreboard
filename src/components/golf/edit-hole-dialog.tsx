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
import { Field, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { deleteHole, editHole, type GolfGame } from '@/stores/golf-store'
import { playerColor } from '@/lib/player-colors'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: GolfGame
	/** The hole to edit, counting from 1. */
	hole: number
}

/** Fixes a mistyped hole: change any score, or delete the whole hole. */
const EditHoleDialog = ({ game, hole }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		setScores(game.players.map((p) => String(p.scores[hole - 1] ?? '')))
		setError('')
		setConfirmDelete(false)
	}

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const parsed = scores.map(parseNumberInput)
		if (parsed.some((s) => !Number.isInteger(s))) {
			setError('Enter a whole-number score for every player.')
			return
		}

		try {
			editHole(hole, parsed, game.id)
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
		deleteHole(hole, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<button
						type="button"
						aria-label={`Edit hole ${hole}`}
						title={`Edit hole ${hole}`}
						className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						H{hole}
					</button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Edit hole {hole}</DialogTitle>
						<DialogDescription>
							Fix a score, or delete the hole if it shouldn't count.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{game.players.map((player, index) => (
							<Field key={player.id}>
								<Label htmlFor={`edit-score-${index}`}>
									<span
										aria-hidden="true"
										className="size-4 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</Label>
								<Input
									id={`edit-score-${index}`}
									name={`edit-score-${index}`}
									type="number"
									inputMode="numeric"
									step={1}
									autoComplete="off"
									value={scores[index] ?? ''}
									onChange={handleScoreChange(index)}
								/>
							</Field>
						))}
					</FieldGroup>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter className="sm:justify-between">
						<Button type="button" variant="destructive" onClick={handleDelete}>
							{confirmDelete ? 'Yes, delete it' : 'Delete hole'}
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

export default EditHoleDialog
