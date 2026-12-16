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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
	DEFAULT_SCORING,
	MAX_OUTCOME_POINTS,
	MAX_TARGET_SCORE,
	MIN_TARGET_SCORE,
	OUTCOME_LABELS,
	OUTCOMES,
	setRules,
	type EuchreGame,
	type EuchreOutcome,
	type EuchreScoring,
} from '@/stores/euchre-store'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: EuchreGame
}

const TARGET_PRESETS = [5, 7, 10, 11, 15]

const OUTCOME_HINTS: Record<EuchreOutcome, string> = {
	made: 'Callers take 3 or 4 tricks',
	march: 'Callers take all 5',
	loner: 'Alone and took all 5',
	euchred: 'To the defenders',
}

type PointsForm = Record<EuchreOutcome, string>

const toForm = (scoring: EuchreScoring) =>
	Object.fromEntries(OUTCOMES.map((o) => [o, String(scoring[o])])) as PointsForm

const toNumber = parseNumberInput

/** The target and what each result is worth. Changing points re-scores the hands logged so far. */
const RulesDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [target, setTarget] = useState<string>('')
	const [points, setPoints] = useState<PointsForm>(() => toForm(game.scoring))
	const [error, setError] = useState<string>('')

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setTarget(String(game.targetScore))
			setPoints(toForm(game.scoring))
			setError('')
		}
		setIsOpen(open)
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			setRules(
				{
					targetScore: toNumber(target),
					scoring: {
						made: toNumber(points.made),
						march: toNumber(points.march),
						loner: toNumber(points.loner),
						euchred: toNumber(points.euchred),
					},
				},
				game.id,
			)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const isStandard = OUTCOMES.every((o) => points[o] === String(DEFAULT_SCORING[o]))

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change target and points">
						<SlidersHorizontalIcon />
						To {game.targetScore}
					</Button>
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Table rules</DialogTitle>
						<DialogDescription>
							Set these up the way your table plays. New point values re-score the
							hands already logged; points you typed in stay as they are.
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-2">
						<Label htmlFor="euchre-target">Play to</Label>
						<Input
							id="euchre-target"
							type="number"
							inputMode="numeric"
							min={MIN_TARGET_SCORE}
							max={MAX_TARGET_SCORE}
							step={1}
							autoComplete="off"
							value={target}
							onChange={(e) => {
								setTarget(e.target.value)
								setError('')
							}}
						/>
						<div className="flex flex-wrap gap-2">
							{TARGET_PRESETS.map((preset) => (
								<Button
									key={preset}
									type="button"
									size="xs"
									variant={String(preset) === target ? 'default' : 'outline'}
									onClick={() => {
										setTarget(String(preset))
										setError('')
									}}
								>
									{preset}
								</Button>
							))}
						</div>
					</div>

					<fieldset className="grid gap-3">
						<legend className="mb-2 flex w-full items-center justify-between gap-2 text-sm font-extrabold">
							Points
							{!isStandard && (
								<Button
									type="button"
									size="xs"
									variant="outline"
									onClick={() => {
										setPoints(toForm(DEFAULT_SCORING))
										setError('')
									}}
								>
									Standard (1, 2, 4, 2)
								</Button>
							)}
						</legend>
						<div className="grid grid-cols-2 gap-3">
							{OUTCOMES.map((outcome) => (
								<div key={outcome} className="grid gap-1">
									<Label htmlFor={`euchre-points-${outcome}`}>
										{OUTCOME_LABELS[outcome]}
									</Label>
									<Input
										id={`euchre-points-${outcome}`}
										type="number"
										inputMode="numeric"
										min={0}
										max={MAX_OUTCOME_POINTS}
										step={1}
										autoComplete="off"
										value={points[outcome]}
										onChange={(e) => {
											setPoints((prev) => ({
												...prev,
												[outcome]: e.target.value,
											}))
											setError('')
										}}
									/>
									<span className="text-xs font-bold text-muted-foreground">
										{OUTCOME_HINTS[outcome]}
									</span>
								</div>
							))}
						</div>
					</fieldset>

					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Save</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RulesDialog
