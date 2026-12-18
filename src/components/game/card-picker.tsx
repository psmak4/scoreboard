import {
	addCard,
	addProblem,
	cardCount,
	cardTotal,
	nameOf,
	removeCard,
	type CardCounts,
	type CardDeck,
} from '@/lib/card-count'
import { cn } from '@/lib/utils'
import { SpadeIcon, XIcon } from 'lucide-react'
import { useState } from 'react'

type PickerParams = {
	deck: CardDeck
	/** The cards tapped into this hand so far. */
	counts: CardCounts
	/** Every hand being tapped in the same dialog, this one included: they share one deck. */
	pool: CardCounts
	onChange: (counts: CardCounts) => void
	/** Whose hand this is, for screen readers: "Ann's hand". */
	label: string
	/** What to tap, shown until the first card goes in. */
	hint?: string
	className?: string
}

/**
 * Tap each card left in a hand and it adds them up. Tapping a card in the
 * hand row takes one back out. A card the deck has run out of, or one past
 * the hand's size, says why instead of going in.
 */
export const CardPicker = ({
	deck,
	counts,
	pool,
	onChange,
	label,
	hint = 'Tap the cards left in the hand.',
	className,
}: PickerParams) => {
	const [problem, setProblem] = useState<string>('')
	const total = cardTotal(deck, counts)
	const count = cardCount(counts)
	const picked = deck.kinds.filter((kind) => (counts[kind.id] ?? 0) > 0)
	// Cards with a tag ("wild") need a line more.
	const tall = deck.kinds.some((kind) => kind.tag)

	const add = (kindId: string) => {
		const kind = deck.kinds.find((k) => k.id === kindId)
		if (!kind) return
		const next = addCard(deck, counts, pool, kind)
		if (typeof next === 'string') {
			setProblem(next)
			return
		}
		setProblem('')
		onChange(next)
	}

	const remove = (kindId: string) => {
		setProblem('')
		onChange(removeCard(counts, kindId))
	}

	return (
		<div
			role="group"
			aria-label={`Cards in ${label}`}
			className={cn('grid gap-2 rounded-xl border-2 border-ink bg-card p-2', className)}
		>
			<div className="grid grid-cols-7 gap-1">
				{deck.kinds.map((kind) => {
					const n = counts[kind.id] ?? 0
					const blocked = addProblem(deck, counts, pool, kind) !== null
					return (
						<button
							key={kind.id}
							type="button"
							aria-label={`Add ${nameOf(kind)}${kind.tag === 'wild' ? ' (wild)' : ''}, ${kind.points} points${n > 0 ? `, ${n} in hand` : ''}`}
							onClick={() => add(kind.id)}
							className={cn(
								'relative flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-ink leading-none shadow-[2px_2px_0_var(--ink)] outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-x-px active:translate-y-px active:shadow-none',
								tall ? 'h-16' : 'h-14',
								kind.highlight ? 'bg-sun' : 'bg-card',
								blocked && 'opacity-40 shadow-none',
							)}
						>
							<span
								className={cn(
									'font-heading',
									kind.label.length > 2 ? 'text-[10px]' : 'text-lg',
								)}
							>
								{kind.label}
							</span>
							<span className="mt-0.5 text-[10px] font-extrabold text-muted-foreground tabular-nums">
								{kind.points}
							</span>
							{kind.tag && (
								<span className="text-[8px] font-black uppercase">{kind.tag}</span>
							)}
							{n > 0 && (
								<span
									aria-hidden="true"
									className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border-2 border-ink bg-tomato text-[10px] font-black text-white tabular-nums"
								>
									{n}
								</span>
							)}
						</button>
					)
				})}
			</div>

			<div className="flex min-h-8 flex-wrap items-center gap-1">
				{picked.length === 0 ? (
					<span className="text-xs font-bold text-muted-foreground">{hint}</span>
				) : (
					picked.map((kind) => {
						const n = counts[kind.id] ?? 0
						return (
							<button
								key={kind.id}
								type="button"
								aria-label={`Take out ${nameOf(kind)}, ${n} in hand`}
								onClick={() => remove(kind.id)}
								className="inline-flex cursor-pointer items-center gap-1 rounded-full border-2 border-ink bg-background py-0.5 pr-1 pl-2 text-xs font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
							>
								{n > 1 ? `${kind.label} ×${n}` : kind.label}
								<XIcon aria-hidden="true" className="size-3.5" strokeWidth={3} />
							</button>
						)
					})
				)}
			</div>

			<p
				aria-live="polite"
				className="flex items-baseline justify-between gap-2 text-sm font-extrabold"
			>
				<span>
					{count} {count === 1 ? 'card' : 'cards'}
					{deck.maxCards !== undefined && (
						<span className="font-bold text-muted-foreground"> of {deck.maxCards}</span>
					)}
				</span>
				<span className="tabular-nums">
					{total} {total === 1 ? 'point' : 'points'}
				</span>
			</p>

			{problem && (
				<p role="alert" className="text-xs font-bold text-destructive">
					{problem}
				</p>
			)}
		</div>
	)
}

type ToggleParams = {
	pressed: boolean
	onPressedChange: (pressed: boolean) => void
	/** Whose hand, for screen readers. */
	label: string
	className?: string
	/** `row` stretches to the row's height; `sm` matches the small button. */
	size?: 'row' | 'sm'
	/** Show just the spade: on phones (`phone`), where the row is tight, or always. */
	compact?: false | 'phone' | 'always'
}

/** Switches a score field between typing a number and tapping the cards. */
export const TapCardsToggle = ({
	pressed,
	onPressedChange,
	label,
	className,
	size = 'row',
	compact = false,
}: ToggleParams) => (
	<button
		type="button"
		aria-pressed={pressed}
		aria-label={`Tap the cards in ${label}`}
		title="Tap the cards"
		onClick={() => onPressedChange(!pressed)}
		className={cn(
			'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 border-ink font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-x-px active:translate-y-px active:shadow-none',
			size === 'row' && 'rounded-xl border-3 px-3 text-sm shadow-[3px_3px_0_var(--ink)]',
			size === 'sm' && 'h-9 rounded-lg border-2 px-3 text-sm shadow-[3px_3px_0_var(--ink)]',
			pressed ? 'bg-sun' : 'bg-card',
			className,
		)}
	>
		<SpadeIcon aria-hidden="true" className="size-4" />
		<span
			className={
				compact === 'always'
					? 'sr-only'
					: compact === 'phone'
						? 'max-sm:sr-only'
						: undefined
			}
		>
			Cards
		</span>
	</button>
)
