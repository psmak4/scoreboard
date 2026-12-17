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
import { Choice } from '@/components/game/rule-controls'
import {
	MAX_ROUND_COUNT,
	MAX_TARGET_SCORE,
	MAX_TITLE_LENGTH,
	MIN_ROUND_COUNT,
	MIN_TARGET_SCORE,
	goalLabel,
	setSetup,
	winsLabel,
	type ScorePadGame,
	type ScorePadGoal,
} from '@/stores/score-pad-store'
import { parseNumberInput } from '@/lib/utils'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type ReactElement, type SubmitEvent } from 'react'

type Params = {
	game: ScorePadGame
	/** A different button to open it with; defaults to a small "High wins · No limit" one. */
	trigger?: ReactElement
}

const GOALS: readonly { id: ScorePadGoal; label: string; hint: string }[] = [
	{ id: 'open', label: 'No limit', hint: 'Play until you tap End game.' },
	{
		id: 'target',
		label: 'Target score',
		hint: 'The game ends with the round where anyone reaches it.',
	},
	{ id: 'rounds', label: 'Set rounds', hint: 'The game ends after the last round.' },
]

const TARGET_PRESETS = [50, 100, 500, 1000]
const ROUND_PRESETS = [3, 5, 10, 13]

/** Names the game and sets what wins and when it ends. Any of it can change mid-game. */
const SetupDialog = ({ game, trigger }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [title, setTitle] = useState<string>('')
	const [lowWins, setLowWins] = useState<boolean>(false)
	const [goal, setGoal] = useState<ScorePadGoal>('open')
	const [target, setTarget] = useState<string>('')
	const [rounds, setRounds] = useState<string>('')
	const [error, setError] = useState<string>('')

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setTitle(game.title)
			setLowWins(game.lowWins)
			setGoal(game.goal)
			setTarget(String(game.targetScore))
			setRounds(String(game.roundCount))
			setError('')
		}
		setIsOpen(open)
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		// Only the number for the chosen goal has to make sense; the other keeps its old value.
		const targetScore = goal === 'target' ? parseNumberInput(target) : game.targetScore
		const roundCount = goal === 'rounds' ? parseNumberInput(rounds) : game.roundCount
		try {
			setSetup({ title, lowWins, goal, targetScore, roundCount }, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const goalHint = GOALS.find((g) => g.id === goal)?.hint

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					trigger ?? (
						<Button variant="outline" size="sm" aria-label="Change the game’s setup">
							<SlidersHorizontalIcon />
							{winsLabel(game)} · {goalLabel(game)}
						</Button>
					)
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Game setup</DialogTitle>
						<DialogDescription>
							Name it, pick what wins and when it ends. You can change any of it
							later.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field>
							<Label htmlFor="pad-title">What are you playing?</Label>
							<Input
								id="pad-title"
								name="pad-title"
								autoComplete="off"
								maxLength={MAX_TITLE_LENGTH}
								placeholder="Any other game"
								value={title}
								onChange={(e) => {
									setTitle(e.target.value)
									setError('')
								}}
							/>
						</Field>
						<div className="space-y-2">
							<p id="pad-wins-label" className="text-sm font-extrabold">
								Who wins?
							</p>
							<div
								role="radiogroup"
								aria-labelledby="pad-wins-label"
								className="flex flex-wrap gap-2"
							>
								<Choice
									role="radio"
									on={!lowWins}
									onClick={() => setLowWins(false)}
								>
									Highest total
								</Choice>
								<Choice role="radio" on={lowWins} onClick={() => setLowWins(true)}>
									Lowest total
								</Choice>
							</div>
						</div>
						<div className="space-y-2">
							<p id="pad-goal-label" className="text-sm font-extrabold">
								When does it end?
							</p>
							<div
								role="radiogroup"
								aria-labelledby="pad-goal-label"
								className="flex flex-wrap gap-2"
							>
								{GOALS.map((choice) => (
									<Choice
										key={choice.id}
										role="radio"
										on={goal === choice.id}
										onClick={() => {
											setGoal(choice.id)
											setError('')
										}}
									>
										{choice.label}
									</Choice>
								))}
							</div>
							<p className="text-sm font-bold text-muted-foreground">{goalHint}</p>
						</div>
						{goal === 'target' && (
							<NumberChoice
								id="pad-target"
								label="Target score"
								value={target}
								onChange={(value) => {
									setTarget(value)
									setError('')
								}}
								min={MIN_TARGET_SCORE}
								max={MAX_TARGET_SCORE}
								presets={TARGET_PRESETS}
							/>
						)}
						{goal === 'rounds' && (
							<NumberChoice
								id="pad-rounds"
								label="Rounds"
								value={rounds}
								onChange={(value) => {
									setRounds(value)
									setError('')
								}}
								min={MIN_ROUND_COUNT}
								max={MAX_ROUND_COUNT}
								presets={ROUND_PRESETS}
							/>
						)}
						{error && (
							<p role="alert" className="text-sm font-bold text-destructive">
								{error}
							</p>
						)}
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

/** A number box with a few one-tap presets under it. */
const NumberChoice = ({
	id,
	label,
	value,
	onChange,
	min,
	max,
	presets,
}: {
	id: string
	label: string
	value: string
	onChange: (value: string) => void
	min: number
	max: number
	presets: number[]
}) => (
	<div className="space-y-2">
		<Field>
			<Label htmlFor={id}>{label}</Label>
			<Input
				id={id}
				name={id}
				type="number"
				inputMode="numeric"
				min={min}
				max={max}
				step={1}
				autoComplete="off"
				value={value}
				onChange={(e) => onChange(e.target.value)}
			/>
		</Field>
		<div className="flex flex-wrap gap-2">
			{presets.map((preset) => (
				<Button
					key={preset}
					type="button"
					size="xs"
					variant={String(preset) === value ? 'default' : 'outline'}
					onClick={() => onChange(String(preset))}
				>
					{preset.toLocaleString('en-US')}
				</Button>
			))}
		</div>
	</div>
)

export default SetupDialog
