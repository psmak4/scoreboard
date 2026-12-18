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
import { cn } from '@/lib/utils'
import {
	addRound,
	currentPhase,
	deleteRound,
	editRound,
	PHASE10_DECK,
	PHASES,
	type Phase10Game,
	type Phase10Result,
} from '@/stores/phase10-store'
import { CheckIcon, PlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Row = {
	points: string
	completed: boolean
	/** Whether the user has set `completed` themselves, so typing 0 doesn't override it. */
	touched: boolean
	/** The cards tapped into the hand, or null while points are typed. */
	cards: CardCounts | null
}

type Params = {
	game: Phase10Game
	/** The round to edit, counting from 1. Leave it out to score the next round. */
	round?: number
	className?: string
}

/**
 * Scores a round: each player's penalty points and whether they made their
 * phase. With `round` set, it edits that round instead and can delete it.
 */
const RoundDialog = ({ game, round, className }: Params) => {
	const isEdit = round !== undefined
	const roundNumber = round ?? game.rounds + 1

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [rows, setRows] = useState<Row[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		setRows(
			game.players.map((p) => {
				const saved = isEdit ? p.results[roundNumber - 1] : null
				return {
					points: saved ? String(saved.points) : '',
					completed: saved?.completed ?? false,
					touched: isEdit,
					cards: null,
				}
			}),
		)
		setError('')
		setConfirmDelete(false)
	}

	const updateRow = (index: number, change: (row: Row) => Row) =>
		setRows((prev) => prev.map((row, i) => (i === index ? change(row) : row)))

	const setPoints = (index: number, points: string, cards: CardCounts | null) =>
		// Only the player who went out ends with 0, and you can't go out without making your phase.
		updateRow(index, (row) => ({
			...row,
			points,
			cards,
			completed: row.touched ? row.completed : points.trim() === '0',
		}))

	const handlePointsChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) =>
		setPoints(index, e.target.value, null)

	const setCards = (index: number, cards: CardCounts | null) => {
		if (cards) setPoints(index, String(cardTotal(PHASE10_DECK, cards)), cards)
		else updateRow(index, (row) => ({ ...row, cards: null }))
		setError('')
	}

	const pool = poolCounts(rows.map((row) => row.cards))

	const handleCompletedToggle = (index: number) => () =>
		updateRow(index, (row) => ({ ...row, completed: !row.completed, touched: true }))

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		// In an edit, blank points mean that player sat this round out.
		const results = rows.map((row): Phase10Result | null =>
			row.points.trim() === ''
				? null
				: { points: Number(row.points), completed: row.completed },
		)
		if (!isEdit && results.some((r) => r === null)) {
			setError('Enter points for every player. Use 0 for whoever went out.')
			return
		}
		if (results.some((r) => r !== null && !Number.isInteger(r.points))) {
			setError('Points must be whole numbers.')
			return
		}

		try {
			if (isEdit) editRound(roundNumber, results, game.id)
			else addRound(results as Phase10Result[], game.id)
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
		try {
			deleteRound(roundNumber, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Edit round ${roundNumber}`}
							title={`Edit round ${roundNumber}`}
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							R{roundNumber}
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
							{isEdit ? `Edit round ${roundNumber}` : `Round ${roundNumber}`}
						</DialogTitle>
						<DialogDescription>
							{isEdit
								? 'Fix points or phases. Leave points blank if that player sat this round out.'
								: 'Points left in hand: 5 per 1–9, 10 per 10–12, 15 per Skip, 25 per Wild, or tap the cards. Whoever went out gets 0.'}
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						{game.players.map((player, index) => {
							const row = rows[index]
							if (!row) return null
							const phase = currentPhase(player, roundNumber - 1)
							const satOut = isEdit && row.points.trim() === ''
							return (
								<Field key={player.id}>
									<Label
										htmlFor={`points-${index}`}
										className="flex-wrap leading-tight"
									>
										<span
											aria-hidden="true"
											className="size-4 rounded-full border-2 border-ink"
											style={{ background: playerColor(player.colorIndex) }}
										/>
										{player.name}
										<span className="ml-auto text-xs font-bold text-muted-foreground">
											on phase {phase}: {PHASES[phase - 1]}
										</span>
									</Label>
									<div className="flex gap-2">
										{row.cards ? (
											<output
												id={`points-${index}`}
												className="flex h-12 min-w-0 flex-1 items-center rounded-xl border-3 border-ink bg-card px-3 font-heading text-2xl tabular-nums"
											>
												{row.points}
											</output>
										) : (
											<Input
												id={`points-${index}`}
												name={`points-${index}`}
												type="number"
												inputMode="numeric"
												step={5}
												min={0}
												placeholder="Points"
												autoComplete="off"
												autoFocus={!isEdit && index === 0}
												className="min-w-0 flex-1"
												value={row.points}
												onChange={handlePointsChange(index)}
											/>
										)}
										<TapCardsToggle
											compact="phone"
											pressed={Boolean(row.cards)}
											label={`${player.name}’s hand`}
											onPressedChange={(on) =>
												setCards(index, on ? {} : null)
											}
										/>
										<button
											type="button"
											aria-pressed={row.completed && !satOut}
											disabled={satOut}
											onClick={handleCompletedToggle(index)}
											className={cn(
												'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-3 border-ink px-3 text-sm font-extrabold shadow-[3px_3px_0_var(--ink)] outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none',
												row.completed && !satOut
													? 'bg-mint'
													: 'bg-card hover:bg-background',
											)}
										>
											<span
												aria-hidden="true"
												className="grid size-5 place-items-center rounded-md border-2 border-ink bg-card"
											>
												{row.completed && !satOut && (
													<CheckIcon
														className="size-3.5"
														strokeWidth={4}
													/>
												)}
											</span>
											Made phase {phase}
										</button>
									</div>
									{row.cards && (
										<CardPicker
											deck={PHASE10_DECK}
											counts={row.cards}
											pool={pool}
											label={`${player.name}’s hand`}
											onChange={(cards) => setCards(index, cards)}
										/>
									)}
								</Field>
							)
						})}
					</FieldGroup>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					{isEdit ? (
						<DialogFooter className="sm:justify-between">
							<Button type="button" variant="destructive" onClick={handleDelete}>
								{confirmDelete ? 'Yes, delete it' : 'Delete round'}
							</Button>
							<div className="flex flex-col-reverse gap-2 sm:flex-row">
								<DialogClose render={<Button variant="outline">Cancel</Button>} />
								<Button type="submit">Save</Button>
							</div>
						</DialogFooter>
					) : (
						<DialogFooter>
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">Save round</Button>
						</DialogFooter>
					)}
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RoundDialog
