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
import { FieldGroup } from '@/components/ui/field'
import {
	MAX_CARDS,
	MIN_CARDS,
	rankLabel,
	roundCount,
	setRounds,
	setupLabel,
	wildName,
	type FiveCrownsGame,
	type RoundSetup,
} from '@/stores/five-crowns-store'
import { PencilIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type Params = {
	game: FiveCrownsGame
}

const RANKS = Array.from({ length: MAX_CARDS - MIN_CARDS + 1 }, (_, i) => MIN_CARDS + i)

const PRESETS: { label: string; setup: RoundSetup }[] = [
	{ label: 'Full game', setup: { firstCards: 3, lastCards: 13 } },
	{ label: 'Count down', setup: { firstCards: 13, lastCards: 3 } },
	{ label: 'Quick', setup: { firstCards: 3, lastCards: 7 } },
]

/** A row of rank chips, 3 to K, to pick where the game starts or ends. */
const RankPicker = ({
	label,
	value,
	onChange,
	disabled = false,
}: {
	label: string
	value: number
	onChange: (cards: number) => void
	disabled?: boolean
}) => (
	<fieldset className="grid gap-2" disabled={disabled}>
		<legend className="mb-2 text-sm font-extrabold">{label}</legend>
		<div className="flex flex-wrap gap-1.5">
			{RANKS.map((cards) => (
				<Button
					key={cards}
					type="button"
					size="icon-xs"
					variant={cards === value ? 'default' : 'outline'}
					aria-label={`${wildName(cards)} wild, ${cards} cards`}
					aria-pressed={cards === value}
					onClick={() => onChange(cards)}
				>
					{rankLabel(cards)}
				</Button>
			))}
		</div>
	</fieldset>
)

/**
 * Picks which rounds the game deals: the full 3s-to-kings game, counting down
 * from kings, or a shorter game that starts or ends anywhere in between.
 */
const RoundsDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [setup, setSetup] = useState<RoundSetup>(game)
	const [error, setError] = useState<string>('')

	const started = game.roundsPlayed > 0

	const pick = (next: RoundSetup) => {
		setSetup(next)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			setRounds(setup, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) pick({ firstCards: game.firstCards, lastCards: game.lastCards })
		setIsOpen(open)
	}

	const rounds = roundCount(game)

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change rounds">
						<PencilIcon />
						{rounds} {rounds === 1 ? 'round' : 'rounds'}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Rounds</DialogTitle>
						<DialogDescription>
							Each round deals one more card, and that rank is wild.
							{started && ' Rounds already scored stay as they were.'}
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{!started && (
							<div className="flex flex-wrap gap-2">
								{PRESETS.map((preset) => {
									const active =
										preset.setup.firstCards === setup.firstCards &&
										preset.setup.lastCards === setup.lastCards
									return (
										<Button
											key={preset.label}
											type="button"
											size="xs"
											variant={active ? 'default' : 'outline'}
											aria-pressed={active}
											onClick={() => pick(preset.setup)}
										>
											{preset.label}
										</Button>
									)
								})}
							</div>
						)}
						<RankPicker
							label="First round"
							value={setup.firstCards}
							disabled={started}
							onChange={(firstCards) => pick({ ...setup, firstCards })}
						/>
						<RankPicker
							label="Last round"
							value={setup.lastCards}
							onChange={(lastCards) => pick({ ...setup, lastCards })}
						/>
						<p className="rounded-xl border-2 border-ink bg-background px-3 py-2 text-sm font-extrabold">
							{setupLabel(setup)} · {roundCount(setup)}{' '}
							{roundCount(setup) === 1 ? 'round' : 'rounds'}
						</p>
						{error && (
							<p role="alert" className="text-destructive text-sm">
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

export default RoundsDialog
