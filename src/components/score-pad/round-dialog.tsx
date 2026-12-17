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
import { addRound, deleteRound, editRound, type ScorePadGame } from '@/stores/score-pad-store'
import { playerColor } from '@/lib/player-colors'
import { parseNumberInput } from '@/lib/utils'
import { PlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: ScorePadGame
	/** The round to fix (1-based); leave it out to score the next one. */
	round?: number
	className?: string
}

/** Blank is "sat this round out"; anything else has to be a number. */
const parseScore = (value: string) => (value.trim() === '' ? null : parseNumberInput(value))

/**
 * Scores the next round, or (given `round`) fixes or deletes one. Each player
 * gets a box; a blank box means they sat the round out.
 */
const RoundDialog = ({ game, round, className }: Params) => {
	const isEdit = round !== undefined
	const roundNumber = round ?? game.rounds + 1
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)
	const idPrefix = isEdit ? `edit-${roundNumber}` : 'score'

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setScores(
				game.players.map((p) => {
					const saved = isEdit ? p.scores[roundNumber - 1] : null
					return saved === null || saved === undefined ? '' : String(saved)
				}),
			)
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
		setError('')
	}

	const flipSign = (index: number) => {
		setScores((prev) =>
			prev.map((s, i) => {
				if (i !== index) return s
				const value = s.trim()
				return value.startsWith('-') ? value.slice(1) : `-${value}`
			}),
		)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		const parsed = scores.map(parseScore)
		if (parsed.some((s) => s !== null && !Number.isInteger(s))) {
			setError('Scores are whole numbers. Leave a box blank if they sat out.')
			return
		}
		try {
			if (isEdit) editRound(roundNumber, parsed, game.id)
			else addRound(parsed, game.id)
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
		deleteRound(roundNumber, game.id)
		setIsOpen(false)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Edit round ${roundNumber}`}
							title={`Edit round ${roundNumber}`}
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							R{roundNumber}
						</button>
					) : (
						<Button
							size="lg"
							className={className}
							disabled={game.players.length === 0}
						>
							<PlusIcon className="size-6" strokeWidth={3} />
							Score round {roundNumber}
						</Button>
					)
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? `Edit round ${roundNumber}` : `Round ${roundNumber}`}
						</DialogTitle>
						<DialogDescription>
							{isEdit
								? 'Fix a score, or delete the round if it shouldn’t count.'
								: 'Enter what each player scored this round. Leave a box blank if they sat it out.'}
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{game.players.map((player, index) => (
							<Field key={player.id}>
								<Label htmlFor={`${idPrefix}-${index}`}>
									<span
										aria-hidden="true"
										className="size-4 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</Label>
								<div className="flex gap-2">
									<Input
										id={`${idPrefix}-${index}`}
										name={`${idPrefix}-${index}`}
										// Text, not number, so a lone "-" from the ± button stays put.
										type="text"
										inputMode="numeric"
										autoComplete="off"
										autoFocus={!isEdit && index === 0}
										placeholder={isEdit ? 'Sat out' : undefined}
										value={scores[index] ?? ''}
										onChange={handleScoreChange(index)}
									/>
									{/* Phone number pads have no minus key. */}
									<Button
										type="button"
										variant="outline"
										className="shrink-0 px-3 font-black"
										aria-label={`Flip ${player.name}’s score between plus and minus`}
										onClick={() => flipSign(index)}
									>
										±
									</Button>
								</div>
							</Field>
						))}
					</FieldGroup>
					{error && (
						<p role="alert" className="text-sm font-bold text-destructive">
							{error}
						</p>
					)}
					<DialogFooter className={isEdit ? 'sm:justify-between' : undefined}>
						{isEdit && (
							<Button type="button" variant="destructive" onClick={handleDelete}>
								{confirmDelete ? 'Yes, delete it' : 'Delete round'}
							</Button>
						)}
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">{isEdit ? 'Save' : 'Save round'}</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RoundDialog
