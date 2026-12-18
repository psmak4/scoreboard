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
import { cn, parseNumberInput } from '@/lib/utils'
import {
	addRound,
	deleteRound,
	editRound,
	isDoubled,
	MIN_PLAYERS,
	skyjoDeck,
	type SkyjoGame,
} from '@/stores/skyjo-store'
import { FlagIcon, PlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: SkyjoGame
	/** The round to fix, counting from 1. Leave it out to score the next round. */
	round?: number
	className?: string
}

const deck = skyjoDeck()

/**
 * Scores the next round of Skyjo, or (given `round`) fixes one already
 * scored. Pick who ended the round, then enter what's left in everyone's
 * grid, typed or tapped card by card. The ender's doubling is worked out
 * from those, and shown before you save.
 */
const RoundDialog = ({ game, round, className }: Params) => {
	const isEdit = round !== undefined
	const roundNumber = round ?? game.rounds + 1

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [enderId, setEnderId] = useState<string | null>(null)
	/** Each player's tapped cards, or null while their score is typed. */
	const [tapped, setTapped] = useState<(CardCounts | null)[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		setScores(game.players.map((p) => (isEdit ? String(p.hands[roundNumber - 1] ?? '') : '')))
		setEnderId(isEdit ? (game.enders[roundNumber - 1] ?? null) : null)
		setTapped(game.players.map(() => null))
		setError('')
		setConfirmDelete(false)
	}

	const setScore = (index: number, value: string) => {
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
		setError('')
	}

	const setCards = (index: number, counts: CardCounts | null) => {
		setTapped((prev) => prev.map((c, i) => (i === index ? counts : c)))
		if (counts) setScore(index, String(cardTotal(deck, counts)))
		setError('')
	}

	const pool = poolCounts(tapped)

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) =>
		setScore(index, e.target.value)

	const parsed = scores.map(parseNumberInput)
	const allEntered = parsed.length > 0 && parsed.every((s) => Number.isInteger(s))
	const enderIndex = game.players.findIndex((p) => p.id === enderId)
	const doubles = allEntered && isDoubled(game, parsed, enderIndex)

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		if (!allEntered) {
			setError('Enter a whole-number score for every player.')
			return
		}

		try {
			if (isEdit) editRound(roundNumber, parsed, enderId, game.id)
			else addRound(parsed, enderId, game.id)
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
		deleteRound(roundNumber, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	const idPrefix = isEdit ? `skyjo-edit-${roundNumber}` : 'skyjo-score'

	const trigger = isEdit ? (
		<button
			type="button"
			aria-label={`Edit round ${roundNumber}`}
			title={`Edit round ${roundNumber}`}
			className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
		>
			R{roundNumber}
		</button>
	) : (
		<Button size="lg" className={className} disabled={game.players.length < MIN_PLAYERS}>
			<PlusIcon className="size-6" strokeWidth={3} />
			Score round {roundNumber}
		</Button>
	)

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger render={trigger} />
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? `Edit round ${roundNumber}` : `Round ${roundNumber}`}
						</DialogTitle>
						<DialogDescription>
							Turn over every card, clear any matching columns, then enter what’s left
							in each grid, or tap the cards.
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-2">
						<p className="flex items-center gap-1.5 text-sm font-extrabold">
							<FlagIcon className="size-4" strokeWidth={2.5} aria-hidden="true" />
							Who ended the round?
							{!game.doubleEnder && (
								<span className="font-bold text-muted-foreground">(optional)</span>
							)}
						</p>
						<div
							className="flex flex-wrap gap-2"
							role="radiogroup"
							aria-label="Who ended the round"
						>
							{game.players.map((player) => {
								const picked = enderId === player.id
								return (
									<button
										key={player.id}
										type="button"
										role="radio"
										aria-checked={picked}
										onClick={() => {
											setEnderId(picked ? null : player.id)
											setError('')
										}}
										className={cn(
											'inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-1 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
											picked
												? 'bg-primary text-primary-foreground'
												: 'bg-card',
										)}
									>
										<span
											aria-hidden="true"
											className="size-3 rounded-full border-2 border-ink"
											style={{ background: playerColor(player.colorIndex) }}
										/>
										{player.name}
									</button>
								)
							})}
						</div>
						{game.doubleEnder && (
							<p className="text-sm font-bold text-muted-foreground">
								They turned over their last card first. Unless they have the lowest
								score on their own, their points double.
							</p>
						)}
					</div>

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
									{enderId === player.id && (
										<FlagIcon className="size-4" aria-label="ended the round" />
									)}
								</Label>
								<div className="flex items-center gap-2">
									{tapped[index] ? (
										<output
											id={`${idPrefix}-${index}`}
											className="flex h-12 min-w-0 flex-1 items-center rounded-xl border-3 border-ink bg-card px-3 font-heading text-2xl tabular-nums"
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
											className="min-w-0 flex-1"
											value={scores[index] ?? ''}
											onChange={handleScoreChange(index)}
										/>
									)}
									<TapCardsToggle
										size="sm"
										pressed={Boolean(tapped[index])}
										label={`${player.name}’s grid`}
										onPressedChange={(on) => setCards(index, on ? {} : null)}
									/>
								</div>
								{tapped[index] && (
									<CardPicker
										deck={deck}
										counts={tapped[index]}
										pool={pool}
										label={`${player.name}’s grid`}
										hint="Tap the cards left in the grid. Skip cleared columns."
										onChange={(counts) => setCards(index, counts)}
									/>
								)}
							</Field>
						))}
					</FieldGroup>

					{doubles && !error && (
						<p
							role="status"
							className="rounded-xl border-2 border-ink bg-sun/40 px-3 py-2 text-sm font-bold"
						>
							{game.players[enderIndex].name} ended the round without the lowest
							score, so their {parsed[enderIndex]} doubles to {parsed[enderIndex] * 2}
							.
						</p>
					)}
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter className={isEdit ? 'sm:justify-between' : undefined}>
						{isEdit && (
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
