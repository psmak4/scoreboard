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
import { playerColor } from '@/lib/player-colors'
import { PlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: NertzGame
	disabled?: boolean
	className?: string
}

const AddRoundDialog = ({ game, disabled = false, className }: Params) => {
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

		const parsed = scores.map(parseNumberInput)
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
					<Button
						size="lg"
						className={className}
						disabled={disabled || game.players.length === 0}
					>
						<PlusIcon className="size-6" strokeWidth={3} />
						Score round {roundNumber}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Round {roundNumber}</DialogTitle>
						<DialogDescription>
							+1 per card you played to the center, −2 per card left in your Nertz
							pile.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{game.players.map((player, index) => (
							<Field key={player.id}>
								<Label htmlFor={`score-${index}`}>
									<span
										aria-hidden="true"
										className="size-4 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</Label>
								<Input
									id={`score-${index}`}
									name={`score-${index}`}
									type="number"
									inputMode="numeric"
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
						<Button type="submit">Save round</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default AddRoundDialog
