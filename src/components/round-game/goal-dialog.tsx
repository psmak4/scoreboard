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
import { configFor, type RoundGameConfig, type ScoringMode } from '@/lib/round-games'
import { cn } from '@/lib/utils'
import { setGoal, setMode, type RoundGame } from '@/stores/round-game-store'
import { PencilIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	config: RoundGameConfig
	game: RoundGame
}

const MODES: { mode: ScoringMode; label: string; hint: string }[] = [
	{ mode: 'points', label: 'Points', hint: 'Score the cards left each hand' },
	{ mode: 'hands', label: 'Hands won', hint: 'Just count who goes out' },
]

/**
 * Changes the target score, or the number of hands for set-length games. For
 * games that can count hands won instead (Skip-Bo), it also picks the scoring
 * mode until the first hand is scored.
 */
const GoalDialog = ({ config: base, game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [mode, setModeChoice] = useState<ScoringMode>(game.mode ?? 'points')
	const [error, setError] = useState<string>('')

	const savedMode = game.mode ?? 'points'
	const canPickMode = base.handsMode !== undefined && game.rounds.length === 0
	// While the dialog is open, show the goal for the mode being picked.
	const config = configFor(base, isOpen ? mode : savedMode)
	const isRounds = config.goal.kind === 'rounds'
	const isHands = config.entry === 'tally'
	const triggerLabel = isRounds
		? `${game.goal} ${config.handWord}s`
		: isHands
			? `To ${game.goal} ${game.goal === 1 ? config.handWord : `${config.handWord}s`}`
			: `To ${game.goal}`

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			const goal = value.trim() === '' ? NaN : Number(value)
			const { min, max } = config.goal
			// Check first, so a bad number doesn't leave the mode half-changed.
			if (!Number.isInteger(goal) || goal < min || goal > max) {
				throw new Error(`Enter a whole number from ${min} to ${max}.`)
			}
			if (canPickMode && mode !== savedMode) setMode(base, mode, game.id)
			setGoal(base, goal, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(game.goal))
			setModeChoice(savedMode)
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
							canPickMode
								? 'Change scoring and target'
								: isRounds
									? `Change number of ${config.handWord}s`
									: isHands
										? `Change number of ${config.handWord}s to win`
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
							{canPickMode
								? 'Scoring'
								: isRounds
									? `Number of ${config.handWord}s`
									: isHands
										? `${config.handWord.charAt(0).toUpperCase()}${config.handWord.slice(1)}s to win`
										: 'Target score'}
						</DialogTitle>
						<DialogDescription>
							{isRounds
								? `After the last ${config.handWord}, the highest total wins.`
								: isHands
									? `The first player to win this many ${config.handWord}s wins the game.`
									: 'The first player to reach it with the outright lead wins.'}
						</DialogDescription>
					</DialogHeader>
					{canPickMode && (
						<fieldset className="grid grid-cols-2 gap-2">
							<legend className="sr-only">Keep score by</legend>
							{MODES.map((option) => (
								<label
									key={option.mode}
									className={cn(
										'cursor-pointer rounded-xl border-3 border-ink px-3 py-2 shadow-[2px_2px_0_var(--ink)] has-focus-visible:ring-4 has-focus-visible:ring-ring/60',
										mode === option.mode ? 'bg-sun' : 'bg-white',
									)}
								>
									<input
										type="radio"
										name="mode"
										value={option.mode}
										checked={mode === option.mode}
										onChange={() => {
											setModeChoice(option.mode)
											// Each mode has its own goal; start from its default.
											setValue(
												String(
													option.mode === savedMode
														? game.goal
														: configFor(base, option.mode).goal.default,
												),
											)
											setError('')
										}}
										className="sr-only"
									/>
									<span className="block font-extrabold">{option.label}</span>
									<span className="block text-sm font-bold text-muted-foreground">
										{option.hint}
									</span>
								</label>
							))}
						</fieldset>
					)}
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="goal">
								{isRounds
									? `${config.handWord}s`
									: isHands
										? `${config.handWord.charAt(0).toUpperCase()}${config.handWord.slice(1)}s to win`
										: 'Points'}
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
