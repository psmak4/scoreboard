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
	DOUBLE_BLANK_VALUES,
	SETS,
	doubleName,
	engineDouble,
	fullRoundCount,
	setSetup,
	type MexicanTrainGame,
} from '@/stores/mexican-train-store'
import { Settings2Icon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: MexicanTrainGame
}

/** Picks the domino set, how many rounds to play and what the double-blank is worth. */
const SetupDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [highestDouble, setHighestDouble] = useState<number>(game.highestDouble)
	const [rounds, setRounds] = useState<string>('')
	const [doubleBlank, setDoubleBlank] = useState<number>(game.doubleBlank)
	const [error, setError] = useState<string>('')

	const started = game.roundsPlayed > 0
	const full = fullRoundCount(highestDouble)
	const roundCount = parseNumberInput(rounds)
	const lastEngine = Number.isInteger(roundCount)
		? engineDouble({ highestDouble }, roundCount)
		: null

	const pickSet = (set: number) => {
		// Switching sets keeps a full game a full game.
		const wasFull = Number(rounds) === fullRoundCount(highestDouble)
		setHighestDouble(set)
		if (wasFull || Number(rounds) > fullRoundCount(set)) setRounds(String(fullRoundCount(set)))
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setSetup({ highestDouble, roundCount, doubleBlank }, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setHighestDouble(game.highestDouble)
			setRounds(String(game.roundCount))
			setDoubleBlank(game.doubleBlank)
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change game setup">
						<Settings2Icon />
						{game.roundCount} rounds
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Game setup</DialogTitle>
						<DialogDescription>
							Round 1 starts on your set's highest double, and each round after starts
							one lower.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field>
							<Label id="set-label">Domino set</Label>
							<div
								role="group"
								aria-labelledby="set-label"
								className="flex flex-wrap gap-2"
							>
								{SETS.map((set) => (
									<Button
										key={set}
										type="button"
										size="sm"
										variant={set === highestDouble ? 'default' : 'outline'}
										aria-pressed={set === highestDouble}
										disabled={started && set !== game.highestDouble}
										onClick={() => pickSet(set)}
									>
										Double-{set}
									</Button>
								))}
							</div>
							{started && (
								<p className="text-sm font-bold text-muted-foreground">
									The set is locked once a round is scored.
								</p>
							)}
						</Field>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="rounds">Rounds</Label>
							<div className="flex gap-2">
								<Input
									id="rounds"
									name="rounds"
									type="number"
									inputMode="numeric"
									min={Math.max(1, game.roundsPlayed)}
									max={full}
									step={1}
									autoComplete="off"
									value={rounds}
									onChange={(e) => {
										setRounds(e.target.value)
										setError('')
									}}
									aria-invalid={error ? true : undefined}
									aria-describedby="rounds-hint"
								/>
								<Button
									type="button"
									variant={roundCount === full ? 'default' : 'outline'}
									className="h-auto shrink-0"
									onClick={() => {
										setRounds(String(full))
										setError('')
									}}
								>
									All {full}
								</Button>
							</div>
							<p id="rounds-hint" className="text-sm font-bold text-muted-foreground">
								{lastEngine !== null && lastEngine >= 0
									? `${doubleName(highestDouble)} down to ${doubleName(lastEngine).toLowerCase()}.`
									: `Play 1 to ${full} rounds.`}
							</p>
						</Field>
						<Field>
							<Label id="blank-label">Double-blank left in a hand counts</Label>
							<div
								role="group"
								aria-labelledby="blank-label"
								className="flex flex-wrap gap-2"
							>
								{DOUBLE_BLANK_VALUES.map((value) => (
									<Button
										key={value}
										type="button"
										size="sm"
										variant={value === doubleBlank ? 'default' : 'outline'}
										aria-pressed={value === doubleBlank}
										onClick={() => setDoubleBlank(value)}
									>
										{value === 0 ? '0 (standard)' : '50 points'}
									</Button>
								))}
							</div>
						</Field>
						<FieldError>{error}</FieldError>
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

export default SetupDialog
