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
import { cn } from '@/lib/utils'
import {
	MAX_TARGET_SCORE,
	MIN_TARGET_SCORE,
	setRules,
	type HeartsGame,
	type MoonRule,
} from '@/stores/hearts-store'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type ChangeEvent, type ReactNode, type SubmitEvent } from 'react'

type Params = {
	game: HeartsGame
}

const PRESETS = [50, 100, 150]

const MOON_RULES: { value: MoonRule; label: string }[] = [
	{ value: 'others-add', label: 'Everyone else +26' },
	{ value: 'shooter-subtracts', label: 'Shooter −26' },
]

/** A pill for picking one of a few options. */
const Choice = ({
	on,
	onClick,
	children,
	role,
}: {
	on: boolean
	onClick: () => void
	children: ReactNode
	role?: 'radio'
}) => (
	<button
		type="button"
		role={role}
		aria-checked={on}
		onClick={onClick}
		className={cn(
			'rounded-full border-2 border-ink px-3 py-1.5 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
			on ? 'bg-ink text-white' : 'bg-white',
		)}
	>
		{children}
	</button>
)

/** The game's target and house rules: how a moon shot scores and the jack of diamonds. */
const RulesDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [target, setTarget] = useState<string>('')
	const [moonRule, setMoonRule] = useState<MoonRule>(game.moonRule)
	const [jack, setJack] = useState<boolean>(game.jackOfDiamonds)
	const [error, setError] = useState<string>('')

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setTarget(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setRules(
				{
					targetScore: target.trim() === '' ? NaN : Number(target),
					moonRule,
					jackOfDiamonds: jack,
				},
				game.id,
			)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setTarget(String(game.targetScore))
			setMoonRule(game.moonRule)
			setJack(game.jackOfDiamonds)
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
							Set this game up the way your table plays. Hands already scored stay as
							entered.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="hearts-target">Play to</Label>
							<Input
								id="hearts-target"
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
								aria-describedby={error ? 'hearts-target-error' : undefined}
							/>
							<FieldError id="hearts-target-error">{error}</FieldError>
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
						<div className="space-y-2">
							<p id="moon-rule-label" className="text-sm font-extrabold">
								Shooting the moon
							</p>
							<div
								role="radiogroup"
								aria-labelledby="moon-rule-label"
								className="flex flex-wrap gap-2"
							>
								{MOON_RULES.map((rule) => (
									<Choice
										key={rule.value}
										role="radio"
										on={moonRule === rule.value}
										onClick={() => setMoonRule(rule.value)}
									>
										{rule.label}
									</Choice>
								))}
							</div>
						</div>
						<button
							type="button"
							role="switch"
							aria-checked={jack}
							onClick={() => setJack(!jack)}
							className="flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-white px-3 py-2.5 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							<span>
								<span className="block text-sm font-extrabold">
									Jack of diamonds is −10
								</span>
								<span className="block text-sm font-bold text-muted-foreground">
									Whoever takes it knocks 10 off.
								</span>
							</span>
							<span
								aria-hidden="true"
								className={cn(
									'relative h-6 w-11 shrink-0 rounded-full border-2 border-ink',
									jack ? 'bg-ink' : 'bg-butter',
								)}
							>
								<span
									className={cn(
										'absolute top-1/2 size-4 -translate-y-1/2 rounded-full',
										jack ? 'right-0.5 bg-sun' : 'left-0.5 bg-ink',
									)}
								/>
							</span>
						</button>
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
