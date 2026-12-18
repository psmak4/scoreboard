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
import { CardPicker, TapCardsToggle } from '@/components/game/card-picker'
import { cardTotal, poolCounts, type CardCounts } from '@/lib/card-count'
import { playerColor } from '@/lib/player-colors'
import {
	addRound,
	cardsForRound,
	deleteLastRound,
	editRound,
	fiveCrownsDeck,
	rankLabel,
	wildName,
	type FiveCrownsGame,
} from '@/stores/five-crowns-store'
import { PlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: FiveCrownsGame
	/** The round to fix, counting from 1. Leave it out to score the next round. */
	round?: number
	className?: string
}

/**
 * Scores the next round, or (given `round`) fixes one already scored. Each
 * player's points are entered as counted at the table; "Out" fills in 0 for
 * whoever went out. Only the last round can be deleted, since every round's
 * wild card follows from its place in the game.
 */
const RoundDialog = ({ game, round, className }: Params) => {
	const isEdit = round !== undefined
	const roundNumber = round ?? game.roundsPlayed + 1
	const cards = cardsForRound(game, roundNumber)
	const canDelete = isEdit && round === game.roundsPlayed
	const deck = fiveCrownsDeck(cards)

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	/** Each player's tapped cards, or null while their score is typed. */
	const [tapped, setTapped] = useState<(CardCounts | null)[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		setScores(game.players.map((p) => (isEdit ? String(p.scores[roundNumber - 1] ?? '') : '')))
		setTapped(game.players.map(() => null))
		setError('')
		setConfirmDelete(false)
	}

	const setScore = (index: number, value: string) =>
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))

	const setCards = (index: number, counts: CardCounts | null) => {
		setTapped((prev) => prev.map((c, i) => (i === index ? counts : c)))
		if (counts) setScore(index, String(cardTotal(deck, counts)))
		setError('')
	}

	const pool = poolCounts(tapped)

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) =>
		setScore(index, e.target.value)

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const parsed = scores.map(parseNumberInput)
		if (parsed.some((s) => !Number.isInteger(s))) {
			setError('Enter a whole-number score for every player.')
			return
		}

		try {
			if (isEdit) editRound(roundNumber, parsed, game.id)
			else addRound(parsed, game.id)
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
		deleteLastRound(game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	const idPrefix = isEdit ? `edit-${roundNumber}` : 'score'

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Edit round ${roundNumber}, ${wildName(cards)} wild`}
							title={`Edit round ${roundNumber}`}
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							{rankLabel(cards)}
						</button>
					) : (
						<Button
							size="lg"
							className={className}
							disabled={game.players.length === 0}
						>
							<PlusIcon className="size-6" strokeWidth={3} />
							Score round {roundNumber}
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? 'Edit round' : 'Round'} {roundNumber}: {wildName(cards)} wild
						</DialogTitle>
						<DialogDescription>
							{isEdit
								? `Fix a score${canDelete ? ', or delete the round if it shouldn’t count' : ''}.`
								: `${cards} cards each. Enter the points left in each hand, or tap the cards. 0 for whoever went out.`}
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{game.players.map((player, index) => (
							<Field key={player.id}>
								<Label htmlFor={`${idPrefix}-${index}`}>
									<span
										aria-hidden="true"
										className="size-4 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</Label>
								<div className="flex items-center gap-2">
									{tapped[index] ? (
										<output
											id={`${idPrefix}-${index}`}
											className="flex h-12 min-w-0 flex-1 items-center rounded-xl border-3 border-ink bg-white px-3 font-heading text-2xl tabular-nums"
										>
											{scores[index]}
										</output>
									) : (
										<Input
											id={`${idPrefix}-${index}`}
											name={`${idPrefix}-${index}`}
											type="number"
											inputMode="numeric"
											step={1}
											autoComplete="off"
											autoFocus={!isEdit && index === 0}
											className="min-w-0 flex-1"
											value={scores[index] ?? ''}
											onChange={handleScoreChange(index)}
										/>
									)}
									<TapCardsToggle
										size="sm"
										pressed={Boolean(tapped[index])}
										label={`${player.name}’s hand`}
										onPressedChange={(on) => setCards(index, on ? {} : null)}
									/>
									<Button
										type="button"
										size="sm"
										variant={scores[index] === '0' ? 'default' : 'outline'}
										aria-label={`${player.name} went out`}
										onClick={() => {
											setScore(index, '0')
											if (tapped[index]) setCards(index, {})
										}}
									>
										Out
									</Button>
								</div>
								{tapped[index] && (
									<CardPicker
										deck={deck}
										counts={tapped[index]}
										pool={pool}
										label={`${player.name}’s hand`}
										onChange={(counts) => setCards(index, counts)}
									/>
								)}
							</Field>
						))}
					</FieldGroup>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter className={canDelete ? 'sm:justify-between' : undefined}>
						{canDelete && (
							<Button type="button" variant="destructive" onClick={handleDelete}>
								{confirmDelete ? 'Yes, delete it' : 'Delete round'}
							</Button>
						)}
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">{isEdit ? 'Save' : 'Save round'}</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RoundDialog
