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
import {
	MAX_TARGET_SCORE,
	MIN_TARGET_SCORE,
	setTargetScore,
	type CanastaGame,
} from '@/stores/canasta-store'
import { PencilIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: CanastaGame
}

const PRESETS = [2500, 5000, 7500, 10000]

const TargetScoreDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [error, setError] = useState<string>('')

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setTargetScore(value.trim() === '' ? NaN : Number(value), game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(game.targetScore))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change target score">
						<PencilIcon />
						Target {game.targetScore.toLocaleString('en-US')}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Target score</DialogTitle>
						<DialogDescription>
							The game ends after the hand where a side reaches this. Higher score
							wins.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="target">Play to</Label>
							<Input
								id="target"
								name="target"
								type="number"
								inputMode="numeric"
								min={MIN_TARGET_SCORE}
								max={MAX_TARGET_SCORE}
								step={5}
								autoComplete="off"
								autoFocus
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'target-error' : undefined}
							/>
							<FieldError id="target-error">{error}</FieldError>
						</Field>
						<div className="flex flex-wrap gap-2">
							{PRESETS.map((preset) => (
								<Button
									key={preset}
									type="button"
									size="xs"
									variant={String(preset) === value ? 'default' : 'outline'}
									onClick={() => {
										setValue(String(preset))
										setError('')
									}}
								>
									{preset.toLocaleString('en-US')}
								</Button>
							))}
						</div>
					</FieldGroup>
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Save</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default TargetScoreDialog
