import { useState, type SubmitEvent } from 'react'
import { SlidersHorizontalIcon } from 'lucide-react'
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
import { DEFAULT_RULES, setRules, type QwixxGame, type QwixxRules } from '@/stores/qwixx-store'
import { parseNumberInput } from '@/lib/utils'

type Setting = keyof QwixxRules

const SETTINGS: { key: Setting; label: string; hint: string; presets: number[] }[] = [
	{
		key: 'penaltyPoints',
		label: 'Each penalty costs',
		hint: `Points off the total. The standard is ${DEFAULT_RULES.penaltyPoints}.`,
		presets: [5, 10],
	},
	{
		key: 'penaltiesToEnd',
		label: 'Penalties that end the game',
		hint: `How many penalty boxes a sheet has. The standard is ${DEFAULT_RULES.penaltiesToEnd}.`,
		presets: [3, 4, 5],
	},
	{
		key: 'locksToEnd',
		label: 'Locked rows that end the game',
		hint: `The standard is ${DEFAULT_RULES.locksToEnd}.`,
		presets: [1, 2, 3],
	},
]

const asText = (game: QwixxGame): Record<Setting, string> => ({
	penaltyPoints: String(game.penaltyPoints),
	penaltiesToEnd: String(game.penaltiesToEnd),
	locksToEnd: String(game.locksToEnd),
})

/** The table's house rules: what a penalty costs, and what ends the game. */
const RulesDialog = ({ game }: { game: QwixxGame }) => {
	const [isOpen, setIsOpen] = useState(false)
	const [values, setValues] = useState<Record<Setting, string>>(() => asText(game))
	const [error, setError] = useState('')

	const set = (key: Setting, value: string) => {
		setValues((v) => ({ ...v, [key]: value }))
		setError('')
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValues(asText(game))
			setError('')
		}
		setIsOpen(open)
	}

	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			setRules(
				{
					penaltyPoints: parseNumberInput(values.penaltyPoints),
					penaltiesToEnd: parseNumberInput(values.penaltiesToEnd),
					locksToEnd: parseNumberInput(values.locksToEnd),
				},
				game.id,
			)
			setIsOpen(false)
		} catch (e) {
			if (e instanceof Error) setError(e.message)
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change house rules">
						<SlidersHorizontalIcon />
						House rules
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>House rules</DialogTitle>
						<DialogDescription>
							Play it your table’s way. Totals are recounted from every sheet, and
							your next game starts with these.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{SETTINGS.map(({ key, label, hint, presets }) => (
							<Field key={key}>
								<Label htmlFor={`rule-${key}`}>{label}</Label>
								<Input
									id={`rule-${key}`}
									type="number"
									inputMode="numeric"
									min={0}
									step={1}
									autoComplete="off"
									value={values[key]}
									onChange={(e) => set(key, e.target.value)}
								/>
								<div className="flex flex-wrap items-center gap-2">
									{presets.map((preset) => (
										<Button
											key={preset}
											type="button"
											size="xs"
											variant={
												String(preset) === values[key]
													? 'default'
													: 'outline'
											}
											onClick={() => set(key, String(preset))}
										>
											{preset}
										</Button>
									))}
								</div>
								<p className="text-sm font-bold text-muted-foreground">{hint}</p>
							</Field>
						))}
						{error && <FieldError>{error}</FieldError>}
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
