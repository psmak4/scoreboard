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
import { STANDARD_FARKLE_PENALTY, setRules, type FarkleGame } from '@/stores/farkle-store'
import { parseNumberInput } from '@/lib/utils'

const fmt = (n: number) => n.toLocaleString('en-US')

type Setting = 'targetScore' | 'minToBoard' | 'farklePenalty'

const SETTINGS: {
	key: Setting
	label: string
	hint: string
	presets: { label: string; value: number }[]
}[] = [
	{
		key: 'targetScore',
		label: 'Play to',
		hint: 'Reaching it starts the final round.',
		presets: [5000, 10000, 15000].map((value) => ({ label: fmt(value), value })),
	},
	{
		key: 'minToBoard',
		label: 'To get on the board',
		hint: 'Points a first bank needs. 0 for none.',
		presets: [
			{ label: 'None', value: 0 },
			...[300, 500, 1000].map((value) => ({ label: fmt(value), value })),
		],
	},
	{
		key: 'farklePenalty',
		label: 'Three Farkles in a row cost',
		hint: '0 for no penalty.',
		presets: [
			{ label: 'Nothing', value: 0 },
			{ label: '500', value: 500 },
			{ label: fmt(STANDARD_FARKLE_PENALTY), value: STANDARD_FARKLE_PENALTY },
		],
	},
]

/** The table's house rules: target, minimum to get on the board, and the three-Farkle penalty. */
const RulesDialog = ({ game }: { game: FarkleGame }) => {
	const [isOpen, setIsOpen] = useState(false)
	const [values, setValues] = useState<Record<Setting, string>>({
		targetScore: '',
		minToBoard: '',
		farklePenalty: '',
	})
	const [error, setError] = useState('')

	const set = (key: Setting, value: string) => {
		setValues((v) => ({ ...v, [key]: value }))
		setError('')
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValues({
				targetScore: String(game.targetScore),
				minToBoard: String(game.minToBoard),
				farklePenalty: String(game.farklePenalty),
			})
			setError('')
		}
		setIsOpen(open)
	}

	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		const num = parseNumberInput
		try {
			setRules(
				{
					targetScore: num(values.targetScore),
					minToBoard: num(values.minToBoard),
					farklePenalty: num(values.farklePenalty),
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
						To {fmt(game.targetScore)}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>House rules</DialogTitle>
						<DialogDescription>
							Play it your table’s way. Totals are recounted from every turn, and your
							next game starts with these.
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
									step={50}
									autoComplete="off"
									value={values[key]}
									onChange={(e) => set(key, e.target.value)}
								/>
								<div className="flex flex-wrap items-center gap-2">
									{presets.map((preset) => (
										<Button
											key={preset.label}
											type="button"
											size="xs"
											variant={
												String(preset.value) === values[key]
													? 'default'
													: 'outline'
											}
											onClick={() => set(key, String(preset.value))}
										>
											{preset.label}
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
