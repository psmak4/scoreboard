import { useState } from 'react'
import { LockIcon, LockOpenIcon, MinusIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	NUMBERS_PER_ROW,
	ROWS,
	getTotals,
	rowCrosses,
	rowPoints,
	setSheet,
	sheetProblem,
	type QwixxGame,
	type QwixxPlayer,
	type QwixxSheet,
} from '@/stores/qwixx-store'

type Draft = { rows: QwixxSheet; penalties: number }

const draftOf = (player: QwixxPlayer): Draft => ({
	rows: structuredClone(player.rows),
	penalties: player.penalties,
})

const Stepper = ({
	label,
	value,
	max,
	onChange,
}: {
	label: string
	value: number
	max: number
	onChange: (value: number) => void
}) => (
	<div className="flex items-center gap-1.5">
		<Button
			type="button"
			size="icon-sm"
			variant="outline"
			aria-label={`One fewer ${label}`}
			disabled={value <= 0}
			onClick={() => onChange(value - 1)}
		>
			<MinusIcon />
		</Button>
		<output
			aria-label={label}
			aria-live="polite"
			className="w-8 text-center font-heading text-3xl leading-none tabular-nums"
		>
			{value}
		</output>
		<Button
			type="button"
			size="icon-sm"
			variant="outline"
			aria-label={`One more ${label}`}
			disabled={value >= max}
			onClick={() => onChange(value + 1)}
		>
			<PlusIcon />
		</Button>
	</div>
)

/**
 * One player's whole sheet: how many numbers they crossed in each row, which
 * rows they locked, and their penalties. The totals add up as you go, and a
 * sheet no real game could make is caught before it's saved.
 */
const SheetDialog = ({
	game,
	player,
	onClose,
}: {
	game: QwixxGame
	/** Whose sheet is open; the dialog is closed while this is null. */
	player: QwixxPlayer | null
	onClose: () => void
}) => {
	const [draft, setDraft] = useState<Draft | null>(null)
	const [shownFor, setShownFor] = useState<string | null>(null)
	const [error, setError] = useState('')

	// Start from the saved sheet each time a different player opens.
	if ((player?.id ?? null) !== shownFor) {
		setShownFor(player?.id ?? null)
		setDraft(player ? draftOf(player) : null)
		setError('')
	}

	if (!player || !draft) return null

	const totals = getTotals(draft, game)
	const problem = sheetProblem(draft, game)

	const change = (update: (d: Draft) => Draft) => {
		setDraft((d) => (d ? update(d) : d))
		setError('')
	}

	const save = () => {
		try {
			setSheet(player.id, draft, game.id)
			onClose()
		} catch (e) {
			if (e instanceof Error) setError(e.message)
		}
	}

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<span
							aria-hidden="true"
							className="size-5 shrink-0 rounded-full border-2 border-ink"
							style={{ background: playerColor(player.colorIndex) }}
						/>
						{player.name}’s sheet
					</DialogTitle>
					<DialogDescription>
						Count the numbers crossed in each row. Tap the lock if they locked it; it
						counts as one more cross.
					</DialogDescription>
				</DialogHeader>

				<ul className="grid gap-2.5">
					{ROWS.map((info) => {
						const row = draft.rows[info.id]
						const setRow = (next: Partial<typeof row>) =>
							change((d) => ({
								...d,
								rows: { ...d.rows, [info.id]: { ...d.rows[info.id], ...next } },
							}))
						return (
							<li
								key={info.id}
								className="flex items-center gap-2 rounded-2xl border-3 border-ink px-3 py-2"
								style={{ background: info.color }}
							>
								<div className="min-w-0 flex-1">
									<p className="font-heading text-xl leading-none tracking-wide">
										{info.name}
									</p>
									<p className="text-xs font-extrabold">
										{info.first} → {info.last} · {rowCrosses(row)} ✕ ={' '}
										{rowPoints(row)}
									</p>
								</div>
								<Stepper
									label={`${info.name} numbers crossed`}
									value={row.numbers}
									max={NUMBERS_PER_ROW}
									onChange={(numbers) => setRow({ numbers })}
								/>
								<button
									type="button"
									role="switch"
									aria-checked={row.locked}
									aria-label={`${info.name} locked`}
									onClick={() => setRow({ locked: !row.locked })}
									className={cn(
										'grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-3 border-ink outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
										row.locked ? 'bg-ink text-sun' : 'bg-white text-ink/50',
									)}
								>
									{row.locked ? (
										<LockIcon className="size-5" />
									) : (
										<LockOpenIcon className="size-5" />
									)}
								</button>
							</li>
						)
					})}
				</ul>

				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<p className="font-extrabold">Penalties</p>
						<p className="text-xs font-bold text-muted-foreground">
							−{game.penaltyPoints} each
						</p>
					</div>
					<div className="flex gap-1.5" role="group" aria-label="Penalties">
						{Array.from({ length: game.penaltiesToEnd }, (_, i) => {
							const crossed = i < draft.penalties
							return (
								<button
									key={i}
									type="button"
									aria-pressed={crossed}
									aria-label={`Penalty ${i + 1}`}
									onClick={() =>
										change((d) => ({
											...d,
											penalties: d.penalties === i + 1 ? i : i + 1,
										}))
									}
									className={cn(
										'grid size-10 cursor-pointer place-items-center rounded-lg border-3 border-ink font-heading text-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
										crossed ? 'bg-foreground text-background' : 'bg-card',
									)}
								>
									{crossed ? '✕' : ''}
								</button>
							)
						})}
					</div>
				</div>

				<div className="flex items-baseline justify-between rounded-2xl border-3 border-ink bg-background px-4 py-2">
					<span className="font-extrabold">Total</span>
					<span className="font-heading text-3xl tabular-nums">{totals.total}</span>
				</div>

				{(error || problem) && (
					<p role="alert" className="text-sm font-bold text-destructive">
						{error || problem}
					</p>
				)}

				<DialogFooter>
					<DialogClose render={<Button variant="outline">Cancel</Button>} />
					<Button onClick={save} disabled={problem !== null}>
						Save sheet
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

export default SheetDialog
