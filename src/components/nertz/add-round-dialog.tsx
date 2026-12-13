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
import { addRound, type NertzGame } from '@/stores/nertz-store'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: NertzGame
	disabled?: boolean
}

const AddRoundDialog = ({ game, disabled = false }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [error, setError] = useState<string>('')

	const roundNumber = game.rounds + 1

	const resetForm = () => {
		setScores(game.players.map(() => ''))
		setError('')
	}

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const parsed = scores.map((s) => (s.trim() === '' ? NaN : Number(s)))
		if (parsed.some((s) => !Number.isInteger(s))) {
			setError('Enter a whole-number score for every player.')
			return
		}

		try {
			addRound(parsed, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button disabled={disabled || game.players.length === 0}>
						Add Round {roundNumber} Scores
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit}>
					<DialogHeader>
						<DialogTitle>Round {roundNumber}</DialogTitle>
						<DialogDescription>
							Enter each player's score for this round. Scores can be negative.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{game.players.map((player, index) => (
							<Field key={player.name}>
								<Label htmlFor={`score-${index}`}>{player.name}</Label>
								<Input
									id={`score-${index}`}
									name={`score-${index}`}
									type="number"
									step={1}
									autoComplete="off"
									autoFocus={index === 0}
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
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Save Round</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default AddRoundDialog
