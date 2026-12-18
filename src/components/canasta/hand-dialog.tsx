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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CardPicker, TapCardsToggle } from '@/components/game/card-picker'
import { cardTotal, poolCounts, type CardCounts } from '@/lib/card-count'
import { cn, parseNumberInput } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	addHand,
	breakdownParts,
	CANASTA_DECK,
	deleteHand,
	editHand,
	getStandings,
	MAX_CANASTAS,
	scoreGame,
	type CanastaGame,
	type GoingOut,
	type HandBreakdown,
	type SideHand,
} from '@/stores/canasta-store'
import { CalculatorIcon, PlusIcon } from 'lucide-react'
import { useState, type ReactNode, type SubmitEvent } from 'react'

type CountForm = {
	natural: string
	mixed: string
	redThrees: number
	out: GoingOut
	melded: string
	inHand: string
	/** Cards tapped for `melded` / `inHand`, or null while typed. */
	meldedCards: CardCounts | null
	inHandCards: CardCounts | null
}

type CardField = 'melded' | 'inHand'
const CARDS_KEY = { melded: 'meldedCards', inHand: 'inHandCards' } as const
const CARD_FIELDS: { field: CardField; title: string; hint: string }[] = [
	{ field: 'melded', title: 'Cards melded', hint: 'Tap every card the side melded.' },
	{ field: 'inHand', title: 'Cards left in hand', hint: 'Tap the cards left in their hands.' },
]

type SideForm = { points: string; counting: boolean; count: CountForm }

type Params = {
	game: CanastaGame
	/** The hand to edit, counting from 1. Leave out to score a new hand. */
	hand?: number
	className?: string
}

const OUT_KINDS: { out: GoingOut; label: string }[] = [
	{ out: 'none', label: 'No' },
	{ out: 'out', label: 'Went out +100' },
	{ out: 'concealed', label: 'Concealed +200' },
]

const emptyCount = (): CountForm => ({
	natural: '0',
	mixed: '0',
	redThrees: 0,
	out: 'none',
	melded: '',
	inHand: '',
	meldedCards: null,
	inHandCards: null,
})

const emptySide = (): SideForm => ({ points: '', counting: false, count: emptyCount() })

const toForm = (hand: SideHand): SideForm => {
	const b = hand.breakdown
	return {
		points: String(hand.points),
		counting: Boolean(b),
		count: b
			? {
					natural: String(b.natural),
					mixed: String(b.mixed),
					redThrees: b.redThrees,
					out: b.out,
					melded: String(b.melded),
					inHand: String(b.inHand),
					meldedCards: null,
					inHandCards: null,
				}
			: emptyCount(),
	}
}

/** Blank boxes in the count-up count as 0, so you only fill in what you had. */
const toCount = (s: string) => (s.trim() === '' ? 0 : Number(s))

const toBreakdown = (c: CountForm): HandBreakdown => ({
	natural: toCount(c.natural),
	mixed: toCount(c.mixed),
	redThrees: c.redThrees,
	out: c.out,
	melded: toCount(c.melded),
	inHand: toCount(c.inHand),
})

const fromForm = (form: SideForm): SideHand => {
	if (form.counting) {
		const breakdown = toBreakdown(form.count)
		return { points: breakdownParts(breakdown).total, breakdown }
	}
	return { points: parseNumberInput(form.points) }
}

const signed = (n: number) =>
	n > 0
		? `+${n.toLocaleString('en-US')}`
		: n < 0
			? `−${Math.abs(n).toLocaleString('en-US')}`
			: '0'

const NumberBox = ({
	id,
	label,
	value,
	onChange,
	step = 5,
	max,
	placeholder,
	cards,
}: {
	id: string
	label: ReactNode
	value: string
	onChange: (value: string) => void
	step?: number
	max?: number
	placeholder?: string
	/** Offer tapping the cards instead; `counts` set means they're being tapped. */
	cards?: {
		counts: CardCounts | null
		onToggle: (on: boolean) => void
		label: string
	}
}) => (
	<div className="grid content-start gap-1">
		<Label htmlFor={id} className="text-xs">
			{label}
		</Label>
		<div className="flex gap-1.5">
			{cards?.counts ? (
				<output
					id={id}
					className="flex h-12 min-w-0 flex-1 items-center rounded-xl border-3 border-ink bg-card px-3 text-lg font-bold tabular-nums"
				>
					{value || '0'}
				</output>
			) : (
				<Input
					id={id}
					type="number"
					inputMode="numeric"
					min={0}
					max={max}
					step={step}
					autoComplete="off"
					placeholder={placeholder}
					className="min-w-0 flex-1"
					value={value}
					onChange={(e) => onChange(e.target.value)}
				/>
			)}
			{cards && (
				<TapCardsToggle
					compact="always"
					pressed={Boolean(cards.counts)}
					label={cards.label}
					onPressedChange={cards.onToggle}
				/>
			)}
		</div>
	</div>
)

/** Scores a new hand, or fixes or deletes an old one when `hand` is given. */
const HandDialog = ({ game, hand, className }: Params) => {
	const isEdit = hand !== undefined
	const number = hand ?? game.hands.length + 1

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [sides, setSides] = useState<SideForm[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	// What each side needed to open this hand, from its score going in.
	const results = scoreGame(game)
	const minimums = isEdit
		? results.map((r) => r[number - 1]?.minimum ?? 50)
		: getStandings(game).map((s) => s.minimum)

	const updateSide = (i: number, update: (form: SideForm) => SideForm) => {
		setSides((prev) => prev.map((f, j) => (j === i ? update(f) : f)))
		setError('')
	}

	const updateCount = (i: number, change: Partial<CountForm>) =>
		updateSide(i, (f) => ({ ...f, count: { ...f.count, ...change } }))

	const setCards = (i: number, field: CardField, counts: CardCounts | null) =>
		updateCount(i, {
			[CARDS_KEY[field]]: counts,
			...(counts ? { [field]: String(cardTotal(CANASTA_DECK, counts)) } : {}),
		})

	// Every pile being tapped comes out of the same two packs.
	const pool = poolCounts(
		sides.flatMap((f) => (f.counting ? [f.count.meldedCards, f.count.inHandCards] : [])),
	)

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			const parsed = sides.map(fromForm)
			if (isEdit) editHand(number, parsed, game.id)
			else addHand(parsed, game.id)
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
		deleteHand(number, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			const existing = isEdit ? game.hands[number - 1] : undefined
			setSides(game.sides.map((_, i) => (existing?.[i] ? toForm(existing[i]) : emptySide())))
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Edit hand ${number}`}
							title={`Edit hand ${number}`}
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							{number}
						</button>
					) : (
						<Button size="lg" className={className}>
							<PlusIcon className="size-6" strokeWidth={3} />
							Score hand {number}
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? `Edit hand ${number}` : `Hand ${number}`}
						</DialogTitle>
						<DialogDescription>
							{isEdit
								? "Fix a score, or delete the hand if it shouldn't count."
								: 'Enter each side’s total for the hand, minus is fine. Or tap Count it up and we’ll add it for you.'}
						</DialogDescription>
					</DialogHeader>

					{game.sides.map((side, i) => {
						const form = sides[i]
						if (!form) return null
						const prefix = `side-${i}`
						const parts = form.counting ? breakdownParts(toBreakdown(form.count)) : null

						return (
							<fieldset
								key={side.id}
								className="grid gap-3 rounded-2xl border-3 border-ink p-3"
								style={{
									background: `color-mix(in oklab, ${playerColor(side.colorIndex)} 22%, var(--card))`,
								}}
							>
								<legend className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-2.5 py-0.5 text-sm font-black">
									<span
										aria-hidden="true"
										className="size-3.5 rounded-full border-2 border-ink"
										style={{ background: playerColor(side.colorIndex) }}
									/>
									{side.name}
									<span className="font-extrabold text-muted-foreground">
										· opens at {minimums[i]}
									</span>
								</legend>

								<div className="flex items-end gap-3">
									<div className="grid flex-1 gap-1.5">
										<Label htmlFor={`${prefix}-points`}>Hand total</Label>
										{parts ? (
											<output
												id={`${prefix}-points`}
												className="flex h-12 items-center rounded-xl border-3 border-ink bg-card px-3 font-heading text-2xl tabular-nums"
											>
												{signed(parts.total)}
											</output>
										) : (
											<Input
												id={`${prefix}-points`}
												type="number"
												inputMode="numeric"
												step={5}
												autoComplete="off"
												autoFocus={i === 0 && !isEdit}
												value={form.points}
												onChange={(e) =>
													updateSide(i, (f) => ({
														...f,
														points: e.target.value,
													}))
												}
											/>
										)}
									</div>
									<Button
										type="button"
										variant={form.counting ? 'default' : 'outline'}
										aria-pressed={form.counting}
										className="h-12"
										onClick={() =>
											updateSide(i, (f) => ({ ...f, counting: !f.counting }))
										}
									>
										<CalculatorIcon />
										Count it up
									</Button>
								</div>

								{parts && (
									<div className="grid gap-3 rounded-xl border-2 border-ink bg-card p-3">
										<div className="grid grid-cols-2 gap-3">
											<NumberBox
												id={`${prefix}-natural`}
												label="Natural canastas (500)"
												step={1}
												max={MAX_CANASTAS}
												value={form.count.natural}
												onChange={(v) => updateCount(i, { natural: v })}
											/>
											<NumberBox
												id={`${prefix}-mixed`}
												label="Mixed canastas (300)"
												step={1}
												max={MAX_CANASTAS}
												value={form.count.mixed}
												onChange={(v) => updateCount(i, { mixed: v })}
											/>
										</div>

										<div className="grid gap-1">
											<span className="text-xs font-extrabold">
												Red threes
											</span>
											<div
												role="radiogroup"
												aria-label={`${side.name}'s red threes`}
												className="flex gap-1"
											>
												{[0, 1, 2, 3, 4].map((n) => (
													<button
														key={n}
														type="button"
														role="radio"
														aria-checked={form.count.redThrees === n}
														onClick={() =>
															updateCount(i, { redThrees: n })
														}
														className={cn(
															'min-w-9 cursor-pointer rounded-lg border-2 border-ink px-2 py-1 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
															form.count.redThrees === n
																? 'bg-tomato'
																: 'bg-card',
														)}
													>
														{n}
													</button>
												))}
											</div>
										</div>

										<div className="grid gap-1">
											<span className="text-xs font-extrabold">
												Going out
											</span>
											<div
												role="radiogroup"
												aria-label={`Did ${side.name} go out?`}
												className="flex flex-wrap gap-1"
											>
												{OUT_KINDS.map(({ out, label }) => (
													<button
														key={out}
														type="button"
														role="radio"
														aria-checked={form.count.out === out}
														onClick={() => updateCount(i, { out })}
														className={cn(
															'cursor-pointer rounded-lg border-2 border-ink px-2 py-1 text-xs font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
															form.count.out === out
																? 'bg-primary text-primary-foreground'
																: 'bg-card',
														)}
													>
														{label}
													</button>
												))}
											</div>
										</div>

										<div className="grid grid-cols-2 gap-3">
											<NumberBox
												id={`${prefix}-melded`}
												label="Cards melded (points)"
												placeholder="0"
												value={form.count.melded}
												onChange={(v) => updateCount(i, { melded: v })}
												cards={{
													counts: form.count.meldedCards,
													label: `${side.name}’s melded cards`,
													onToggle: (on) =>
														setCards(i, 'melded', on ? {} : null),
												}}
											/>
											<NumberBox
												id={`${prefix}-in-hand`}
												label="Cards left in hand (minus)"
												placeholder="0"
												value={form.count.inHand}
												onChange={(v) => updateCount(i, { inHand: v })}
												cards={{
													counts: form.count.inHandCards,
													label: `${side.name}’s cards left in hand`,
													onToggle: (on) =>
														setCards(i, 'inHand', on ? {} : null),
												}}
											/>
										</div>

										{CARD_FIELDS.map(({ field, title, hint }) => {
											const counts = form.count[CARDS_KEY[field]]
											if (!counts) return null
											return (
												<div key={field} className="grid gap-1">
													<span className="text-xs font-extrabold">
														{title}
													</span>
													<CardPicker
														deck={CANASTA_DECK}
														counts={counts}
														pool={pool}
														hint={hint}
														label={`${side.name}’s ${title.toLowerCase()}`}
														onChange={(c) => setCards(i, field, c)}
													/>
												</div>
											)
										})}

										<p className="text-xs font-bold text-muted-foreground">
											Canastas {signed(parts.canastas)} · red threes{' '}
											{signed(parts.redThrees)}
											{parts.out !== 0 &&
												` · going out ${signed(parts.out)}`}{' '}
											· cards {signed(parts.melded + parts.inHand)}
											{parts.redThrees < 0 &&
												'. No melds, so the red threes count against.'}
										</p>
									</div>
								)}
							</fieldset>
						)
					})}

					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter className={isEdit ? 'sm:justify-between' : undefined}>
						{isEdit && (
							<Button type="button" variant="destructive" onClick={handleDelete}>
								{confirmDelete ? 'Yes, delete it' : 'Delete hand'}
							</Button>
						)}
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">{isEdit ? 'Save' : 'Save hand'}</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default HandDialog
