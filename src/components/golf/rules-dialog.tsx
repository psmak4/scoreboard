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
import { Choice, RuleSwitch } from '@/components/game/rule-controls'
import {
	CARD_CHOICES,
	MAX_HOLE_COUNT,
	MIN_HOLE_COUNT,
	holeScoreRange,
	rulesLabel,
	rulesOf,
	setHoleCount,
	setRules,
	type GolfCards,
	type GolfGame,
} from '@/stores/golf-store'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: GolfGame
}

const PRESETS = [4, 9, 12, 18]

const RulesDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [cards, setCards] = useState<GolfCards>(rulesOf(game).cards)
	const [jokers, setJokers] = useState<boolean>(rulesOf(game).jokers)
	const [error, setError] = useState<string>('')
	const [rulesError, setRulesError] = useState<string>('')
	const range = holeScoreRange({ cards, jokers })

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setRules({ cards, jokers }, game.id)
		} catch (error) {
			if (error instanceof Error) setRulesError(error.message)
			return
		}
		try {
			setHoleCount(parseNumberInput(value), game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(game.holeCount))
			setCards(rulesOf(game).cards)
			setJokers(rulesOf(game).jokers)
			setError('')
			setRulesError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change holes and house rules">
						<SlidersHorizontalIcon />
						{game.holeCount} holes · {rulesLabel(rulesOf(game))}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Course rules</DialogTitle>
						<DialogDescription>
							One hole is one hand. After the last hole, the lowest total wins.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="holes">Holes</Label>
							<Input
								id="holes"
								name="holes"
								type="number"
								inputMode="numeric"
								min={MIN_HOLE_COUNT}
								max={MAX_HOLE_COUNT}
								step={1}
								autoComplete="off"
								autoFocus
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'holes-error' : undefined}
							/>
							<FieldError id="holes-error">{error}</FieldError>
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
									{preset}
								</Button>
							))}
						</div>
						<div className="space-y-2">
							<p id="golf-cards-label" className="text-sm font-extrabold">
								Cards each
							</p>
							<div
								role="radiogroup"
								aria-labelledby="golf-cards-label"
								className="flex flex-wrap gap-2"
							>
								{CARD_CHOICES.map((choice) => (
									<Choice
										key={choice}
										role="radio"
										on={cards === choice}
										onClick={() => {
											setCards(choice)
											setRulesError('')
										}}
									>
										{choice} cards
									</Choice>
								))}
							</div>
						</div>
						<RuleSwitch
							on={jokers}
							onChange={(on) => {
								setJokers(on)
								setRulesError('')
							}}
							title="Jokers are −2"
							hint="Shuffle the two jokers in. A pair of them still cancels to 0."
						/>
						<p className="text-sm font-bold text-muted-foreground">
							A hand can score {range.min} to {range.max} with these rules.
						</p>
						{rulesError && (
							<p role="alert" className="text-sm font-bold text-destructive">
								{rulesError}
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

export default RulesDialog
