import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

/** A pill for picking one of a few options. */
export const Choice = ({
	on,
	onClick,
	children,
	role,
	disabled,
}: {
	on: boolean
	onClick: () => void
	children: ReactNode
	role?: 'radio'
	disabled?: boolean
}) => (
	<button
		type="button"
		role={role}
		aria-checked={on}
		onClick={onClick}
		disabled={disabled}
		className={cn(
			'rounded-full border-2 border-ink px-3 py-1.5 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-50',
			on ? 'bg-primary text-primary-foreground' : 'bg-card',
		)}
	>
		{children}
	</button>
)

/** An on/off house rule, with a title and one line about what it does. */
export const RuleSwitch = ({
	on,
	onChange,
	title,
	hint,
	disabled,
}: {
	on: boolean
	onChange: (on: boolean) => void
	title: string
	hint: string
	disabled?: boolean
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={on}
		onClick={() => onChange(!on)}
		disabled={disabled}
		className="flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-card px-3 py-2.5 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-50"
	>
		<span>
			<span className="block text-sm font-extrabold">{title}</span>
			<span className="block text-sm font-bold text-muted-foreground">{hint}</span>
		</span>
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
