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
import { RuleSwitch } from '@/components/game/rule-controls'
import { parseNumberInput } from '@/lib/utils'
import { MAX_TARGET_SCORE, MIN_TARGET_SCORE, setRules, type SkyjoGame } from '@/stores/skyjo-store'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: SkyjoGame
}

const PRESETS = [50, 100, 150]

/** The game's target and whether the round's ender doubles. */
const RulesDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [target, setTarget] = useState<string>('')
	const [doubleEnder, setDoubleEnder] = useState<boolean>(game.doubleEnder)
	const [error, setError] = useState<string>('')

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setTarget(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setRules({ targetScore: parseNumberInput(target), doubleEnder }, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setTarget(String(game.targetScore))
			setDoubleEnder(game.doubleEnder)
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change target and house rules">
						<SlidersHorizontalIcon />
						To {game.targetScore}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>House rules</DialogTitle>
						<DialogDescription>
							Set this game up the way your table plays. Scores already entered follow
							the new rules.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="skyjo-target">Play to</Label>
							<Input
								id="skyjo-target"
								name="target"
								type="number"
								inputMode="numeric"
								min={MIN_TARGET_SCORE}
								max={MAX_TARGET_SCORE}
								step={1}
								autoComplete="off"
								value={target}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'skyjo-target-error' : undefined}
							/>
							<div className="flex flex-wrap gap-2">
								{PRESETS.map((preset) => (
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
						</Field>
						<RuleSwitch
							on={doubleEnder}
							onChange={(on) => {
								setDoubleEnder(on)
								setError('')
							}}
							title="Double the round ender"
							hint="Whoever ends the round doubles their points unless they have the lowest score on their own."
						/>
						<FieldError id="skyjo-target-error">{error}</FieldError>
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
