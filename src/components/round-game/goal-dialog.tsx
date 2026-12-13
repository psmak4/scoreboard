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
import type { RoundGameConfig } from '@/lib/round-games'
import { setGoal, type RoundGame } from '@/stores/round-game-store'
import { PencilIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	config: RoundGameConfig
	game: RoundGame
}

/** Changes the target score, or the number of hands for set-length games. */
const GoalDialog = ({ config, game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [error, setError] = useState<string>('')

	const isRounds = config.goal.kind === 'rounds'
	const triggerLabel = isRounds ? `${game.goal} ${config.handWord}s` : `To ${game.goal}`

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setGoal(config, value.trim() === '' ? NaN : Number(value), game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(game.goal))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button
						variant="outline"
						size="sm"
						aria-label={
							isRounds
								? `Change number of ${config.handWord}s`
								: 'Change target score'
						}
					>
						<PencilIcon />
						{triggerLabel}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isRounds ? `Number of ${config.handWord}s` : 'Target score'}
						</DialogTitle>
						<DialogDescription>
							{isRounds
								? `After the last ${config.handWord}, the highest total wins.`
								: 'The first player to reach it with the outright lead wins.'}
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="goal">
								{isRounds ? `${config.handWord}s` : 'Points'}
							</Label>
							<Input
								id="goal"
								name="goal"
								type="number"
								inputMode="numeric"
								min={config.goal.min}
								max={config.goal.max}
								step={1}
								autoComplete="off"
								autoFocus
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'goal-error' : undefined}
							/>
							<FieldError id="goal-error">{error}</FieldError>
						</Field>
						<div className="flex flex-wrap gap-2">
							{config.goal.presets.map((preset) => (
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
									{preset}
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

export default GoalDialog
