import { cn } from '@/lib/utils'
import { MinusIcon, PlusIcon } from 'lucide-react'

/** A row of numbers 0 to `max` to tap one: a bid or a trick count. */
export const NumberChips = ({
	value,
	max,
	onChange,
	label,
	marked,
}: {
	value: number | undefined
	max: number
	onChange: (n: number) => void
	/** Names the group for screen readers, like "Ann's bid". */
	label: string
	/** A number to ring, like the bid when picking tricks. */
	marked?: number
}) => (
	<div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
		{Array.from({ length: max + 1 }, (_, n) => (
			<button
				key={n}
				type="button"
				role="radio"
				aria-checked={value === n}
				onClick={() => onChange(n)}
				className={cn(
					'grid h-9 min-w-9 place-items-center rounded-lg border-2 border-ink px-1.5 text-base font-black tabular-nums outline-none focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-y-px',
					value === n ? 'bg-primary text-primary-foreground' : 'bg-card',
					marked === n && value !== n && 'border-dashed ring-2 ring-sun',
				)}
			>
				{n}
			</button>
		))}
	</div>
)

/** A small − n + counter for one kind of bonus card. */
export const Counter = ({
	id,
	label,
	value,
	max,
	onChange,
}: {
	id: string
	label: string
	value: number
	max: number
	onChange: (n: number) => void
}) => (
	<div className="flex items-center justify-between gap-2">
		<span id={id} className="text-sm font-extrabold">
			{label}
		</span>
		<div className="flex shrink-0 items-center gap-1" role="group" aria-labelledby={id}>
			<button
				type="button"
				aria-label={`${label}: one fewer`}
				disabled={value <= 0}
				onClick={() => onChange(value - 1)}
				className="grid size-8 place-items-center rounded-lg border-2 border-ink bg-card outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:opacity-40"
			>
				<MinusIcon className="size-4" strokeWidth={3} />
			</button>
			<output
				aria-live="polite"
				className="w-7 text-center font-heading text-xl tabular-nums"
			>
				{value}
			</output>
			<button
				type="button"
				aria-label={`${label}: one more`}
				disabled={value >= max}
				onClick={() => onChange(value + 1)}
				className="grid size-8 place-items-center rounded-lg border-2 border-ink bg-card outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:opacity-40"
			>
				<PlusIcon className="size-4" strokeWidth={3} />
			</button>
		</div>
	</div>
)

/** An on/off bonus, like the black 14, in the same row shape as `Counter`. */
export const Toggle = ({
	label,
	on,
	onChange,
}: {
	label: string
	on: boolean
	onChange: (on: boolean) => void
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={on}
		onClick={() => onChange(!on)}
		className="flex items-center justify-between gap-2 rounded-lg text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
	>
		<span className="text-sm font-extrabold">{label}</span>
		<span
			aria-hidden="true"
			className={cn(
				'relative h-6 w-11 shrink-0 rounded-full border-2 border-ink',
				on ? 'bg-ink' : 'bg-background',
			)}
		>
			<span
				className={cn(
					'absolute top-1/2 size-4 -translate-y-1/2 rounded-full',
					on ? 'right-0.5 bg-sun' : 'left-0.5 bg-foreground',
				)}
			/>
		</span>
	</button>
)
