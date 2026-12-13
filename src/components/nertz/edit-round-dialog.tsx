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
import { deleteRound, editRound, type NertzGame } from '@/stores/nertz-store'
import { playerColor } from '@/lib/player-colors'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: NertzGame
	/** The round to edit, counting from 1. */
	round: number
}

/** Fixes a mistyped round: change any score, or delete the whole round. */
const EditRoundDialog = ({ game, round }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		setScores(game.players.map((p) => String(p.scores[round - 1] ?? '')))
		setError('')
		setConfirmDelete(false)
	}

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		// A blank score means that player sat this round out.
		const parsed = scores.map((s) => (s.trim() === '' ? null : Number(s)))
		if (parsed.some((s) => s !== null && !Number.isInteger(s))) {
			setError('Scores must be whole numbers.')
			return
		}

		try {
			editRound(round, parsed, game.id)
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
		deleteRound(round, game.id)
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
						aria-label={`Edit round ${round}`}
						title={`Edit round ${round}`}
						className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						R{round}
					</button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Edit round {round}</DialogTitle>
						<DialogDescription>
							Fix a score, or leave it blank if that player sat this round out.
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
							{confirmDelete ? 'Yes, delete it' : 'Delete round'}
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

export default EditRoundDialog
