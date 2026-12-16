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
import { playerColor } from '@/lib/player-colors'
import {
	addRound,
	deleteRound,
	doubleName,
	editRound,
	engineDouble,
	type MexicanTrainGame,
} from '@/stores/mexican-train-store'
import { PlusIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

/** Reads the typed pips; anything blank or not a whole number comes back as NaN. */
const parseScores = (scores: string[]) => scores.map(parseNumberInput)

const MISSING = 'Enter the pips left for every player (0 if they went out).'

type FieldsProps = {
	game: MexicanTrainGame
	idPrefix: string
	scores: string[]
	onChange: (index: number, value: string) => void
	autoFocus?: boolean
}

/** One pips box per player, with an "Out" button that fills in 0 for whoever dominoed. */
const PipFields = ({ game, idPrefix, scores, onChange, autoFocus = false }: FieldsProps) => (
	<FieldGroup>
		{game.players.map((player, index) => {
			const id = `${idPrefix}-${index}`
			const isOut = scores[index]?.trim() === '0'
			return (
				<Field key={player.id}>
					<Label htmlFor={id}>
						<span
							aria-hidden="true"
							className="size-4 rounded-full border-2 border-ink"
							style={{ background: playerColor(player.colorIndex) }}
						/>
						{player.name}
					</Label>
					<div className="flex gap-2">
						<Input
							id={id}
							name={id}
							type="number"
							inputMode="numeric"
							min={0}
							step={1}
							autoComplete="off"
							autoFocus={autoFocus && index === 0}
							placeholder="Pips left"
							value={scores[index] ?? ''}
							onChange={(e) => onChange(index, e.target.value)}
						/>
						<Button
							type="button"
							variant={isOut ? 'default' : 'outline'}
							className="h-auto shrink-0"
							aria-pressed={isOut}
							aria-label={`${player.name} went out`}
							onClick={() => onChange(index, '0')}
						>
							Out
						</Button>
					</div>
				</Field>
			)
		})}
	</FieldGroup>
)

/** What a double-blank is worth in this game, as a reminder while counting. */
const countingHint = (game: MexicanTrainGame) =>
	game.doubleBlank === 50
		? 'Count the pips left in each hand. The double-blank counts 50. Tap Out for whoever went out.'
		: 'Count the pips left in each hand. Tap Out for whoever went out.'

type AddProps = {
	game: MexicanTrainGame
	className?: string
}

export const AddRoundDialog = ({ game, className }: AddProps) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [error, setError] = useState<string>('')

	const round = game.roundsPlayed + 1
	const engine = engineDouble(game, round)

	const handleChange = (index: number, value: string) => {
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const parsed = parseScores(scores)
		if (parsed.some((s) => !Number.isInteger(s))) {
			setError(MISSING)
			return
		}

		try {
			addRound(parsed, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setScores(game.players.map(() => ''))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button size="lg" className={className} disabled={game.players.length === 0}>
						<PlusIcon className="size-6" strokeWidth={3} />
						Score round {round}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							Round {round}: {doubleName(engine)}
						</DialogTitle>
						<DialogDescription>{countingHint(game)}</DialogDescription>
					</DialogHeader>
					<PipFields
						game={game}
						idPrefix="pips"
						scores={scores}
						onChange={handleChange}
						autoFocus
					/>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Save round</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

type EditProps = {
	game: MexicanTrainGame
	/** The round to edit, counting from 1. */
	round: number
}

/** Fixes a mistyped round: change anyone's pips, or delete the whole round. */
export const EditRoundDialog = ({ game, round }: EditProps) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const engine = engineDouble(game, round)

	const handleChange = (index: number, value: string) => {
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const parsed = parseScores(scores)
		if (parsed.some((s) => !Number.isInteger(s))) {
			setError(MISSING)
			return
		}

		try {
			editRound(round, parsed, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleDelete = () => {
		if (!confirmDelete) {
			setConfirmDelete(true)
			return
		}
		deleteRound(round, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setScores(game.players.map((p) => String(p.scores[round - 1] ?? '')))
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<button
						type="button"
						aria-label={`Edit round ${round}, ${doubleName(engine)}`}
						title={`Edit round ${round}`}
						className="cursor-pointer rounded-md px-1 font-black tabular-nums underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						{engine}
					</button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							Edit round {round}: {doubleName(engine)}
						</DialogTitle>
						<DialogDescription>
							Fix anyone's pips, or delete the round if it shouldn't count. Later
							rounds move up a double.
						</DialogDescription>
					</DialogHeader>
					<PipFields
						game={game}
						idPrefix="edit-pips"
						scores={scores}
						onChange={handleChange}
					/>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter className="sm:justify-between">
						<Button type="button" variant="destructive" onClick={handleDelete}>
							{confirmDelete ? 'Yes, delete it' : 'Delete round'}
						</Button>
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">Save</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
