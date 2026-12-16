import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
	Dialog,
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
import { deleteTurn, editTurn, type TurnResult } from '@/stores/farkle-store'
import { parseNumberInput } from '@/lib/utils'

const fmt = (n: number) => n.toLocaleString('en-US')

type Props = {
	gameId: string
	playerName: string
	turn: TurnResult
}

/** One cell of the turn-by-turn table, which opens to fix or delete that turn. */
const EditTurnDialog = ({ gameId, playerName, turn }: Props) => {
	const [isOpen, setIsOpen] = useState(false)
	const [value, setValue] = useState('')
	const [error, setError] = useState('')
	const [confirmDelete, setConfirmDelete] = useState(false)

	const save = (points: number) => {
		try {
			editTurn(turn.id, points, gameId)
			setIsOpen(false)
		} catch (e) {
			if (e instanceof Error) setError(e.message)
		}
	}

	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		const points = parseNumberInput(value)
		if (!Number.isInteger(points) || points < 0) {
			setError('Enter the points banked, or tap Farkle.')
			return
		}
		save(points)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(turn.points > 0 ? String(turn.points) : '')
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	const label = turn.points === 0 ? 'Farkle' : fmt(turn.points)

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<button
						type="button"
						aria-label={`${playerName}, turn ${turn.number}: ${label}. Edit`}
						className="w-full rounded-lg px-1.5 py-0.5 text-right font-bold tabular-nums whitespace-nowrap underline decoration-ink/25 decoration-2 underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						{turn.points === 0 ? (
							<span className="font-extrabold text-destructive">
								F{turn.penalty > 0 && ` −${fmt(turn.penalty)}`}
							</span>
						) : (
							fmt(turn.points)
						)}
					</button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{playerName}, turn {turn.number}
						</DialogTitle>
						<DialogDescription>
							Change what they banked, mark it a Farkle, or delete the turn.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="edit-turn-points">Points banked</Label>
							<Input
								id="edit-turn-points"
								type="number"
								inputMode="numeric"
								min={0}
								step={50}
								autoComplete="off"
								autoFocus
								value={value}
								onChange={(e: ChangeEvent<HTMLInputElement>) => {
									setValue(e.target.value)
									setError('')
								}}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'edit-turn-error' : undefined}
							/>
							<FieldError id="edit-turn-error">{error}</FieldError>
						</Field>
					</FieldGroup>
					<DialogFooter className="sm:justify-between">
						{confirmDelete ? (
							<Button
								type="button"
								variant="destructive"
								onClick={() => {
									deleteTurn(turn.id, gameId)
									setIsOpen(false)
								}}
							>
								Yes, delete it
							</Button>
						) : (
							<Button
								type="button"
								variant="outline"
								onClick={() => setConfirmDelete(true)}
							>
								Delete turn
							</Button>
						)}
						<div className="flex gap-2">
							<Button type="button" variant="destructive" onClick={() => save(0)}>
								Farkle
							</Button>
							<Button type="submit">Save</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default EditTurnDialog
