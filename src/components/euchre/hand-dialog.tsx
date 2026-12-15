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
import { cn } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	addHand,
	deleteHand,
	editHand,
	handPoints,
	MAX_HAND_POINTS,
	MIN_HAND_POINTS,
	OUTCOME_LABELS,
	OUTCOMES,
	type EuchreGame,
	type EuchreHand,
	type EuchreOutcome,
} from '@/stores/euchre-store'
import { PencilLineIcon } from 'lucide-react'
import { useState, type ReactNode, type SubmitEvent } from 'react'

type Mode = 'outcome' | 'points'

type Params = {
	game: EuchreGame
	/** The hand to fix, counting from 1. Leave out to type in points for a new hand. */
	hand?: number
	className?: string
}

const toNumber = (s: string) => (s.trim() === '' ? NaN : Number(s))

/** "+2 to Team 2": what an outcome is worth, and to whom. */
const outcomeEffect = (game: EuchreGame, caller: 0 | 1, outcome: EuchreOutcome) => {
	const points = handPoints({ caller, outcome }, game.scoring)
	const t = points[0] !== 0 ? 0 : 1
	return `+${points[t]} to ${game.teams[t].name}`
}

/** A chunky toggle button for the pickers in this dialog. */
const Choice = ({
	checked,
	onClick,
	children,
	color,
}: {
	checked: boolean
	onClick: () => void
	children: ReactNode
	color?: string
}) => (
	<button
		type="button"
		role="radio"
		aria-checked={checked}
		onClick={onClick}
		style={checked && color ? { background: color } : undefined}
		className={cn(
			'flex min-h-12 cursor-pointer flex-col items-start justify-center rounded-xl border-3 border-ink px-3 py-1.5 text-left font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
			checked ? 'shadow-[3px_3px_0_var(--ink)]' : 'bg-white',
			checked && !color && 'bg-sun',
		)}
	>
		{children}
	</button>
)

/**
 * Fixes or deletes a logged hand, or (with no `hand`) logs a new one by
 * typing in each team's points, for anything the one-tap buttons don't cover.
 */
const HandDialog = ({ game, hand, className }: Params) => {
	const isEdit = hand !== undefined
	const number = hand ?? game.hands.length + 1

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [mode, setMode] = useState<Mode>('points')
	const [caller, setCaller] = useState<0 | 1 | null>(null)
	const [outcome, setOutcome] = useState<EuchreOutcome | null>(null)
	const [points, setPoints] = useState<[string, string]>(['', ''])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const handleOpenChange = (open: boolean) => {
		if (open) {
			const saved = isEdit ? game.hands[number - 1] : undefined
			if (saved && saved.outcome !== 'points') {
				setMode('outcome')
				setCaller(saved.caller)
				setOutcome(saved.outcome)
				setPoints(['', ''])
			} else {
				setMode('points')
				setCaller(null)
				setOutcome(null)
				setPoints(saved ? [String(saved.points[0]), String(saved.points[1])] : ['', ''])
			}
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		let entry: EuchreHand
		if (mode === 'outcome') {
			if (caller === null) return setError('Pick the team that called trump.')
			if (outcome === null) return setError('Pick how the hand went.')
			entry = { caller, outcome }
		} else {
			// A blank box means that team got nothing.
			const [a, b] = points.map((p) => (p.trim() === '' ? 0 : toNumber(p)))
			entry = { outcome: 'points', points: [a, b] }
		}

		try {
			if (isEdit) editHand(number, entry, game.id)
			else addHand(entry, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleDelete = () => {
		if (!confirmDelete) return setConfirmDelete(true)
		deleteHand(number, game.id)
		setIsOpen(false)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Fix or delete hand ${number}`}
							className={cn(
								'inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-ink bg-white px-2 py-0.5 font-black tabular-nums outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
								className,
							)}
						>
							{number}
							<PencilLineIcon className="size-3.5" />
						</button>
					) : (
						<Button variant="outline" className={className}>
							<PencilLineIcon />
							Type in points
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? `Fix hand ${number}` : `Hand ${number}`}
						</DialogTitle>
						<DialogDescription>
							{isEdit
								? 'Change how it went, or delete it if it shouldn’t count.'
								: 'Type in what each team scored. Leave a box blank for 0.'}
						</DialogDescription>
					</DialogHeader>

					{isEdit && (
						<div
							role="radiogroup"
							aria-label="How to log it"
							className="grid grid-cols-2 gap-2"
						>
							<Choice checked={mode === 'outcome'} onClick={() => setMode('outcome')}>
								Who called it
							</Choice>
							<Choice checked={mode === 'points'} onClick={() => setMode('points')}>
								Type in points
							</Choice>
						</div>
					)}

					{mode === 'outcome' ? (
						<>
							<div className="grid gap-2">
								<span className="text-sm font-extrabold">Who called trump?</span>
								<div
									role="radiogroup"
									aria-label="Who called trump"
									className="grid grid-cols-2 gap-2"
								>
									{game.teams.map((team, t) => (
										<Choice
											key={team.id}
											checked={caller === t}
											color={playerColor(team.colorIndex)}
											onClick={() => {
												setCaller(t as 0 | 1)
												setError('')
											}}
										>
											<span className="truncate">{team.name}</span>
										</Choice>
									))}
								</div>
							</div>
							<div className="grid gap-2">
								<span className="text-sm font-extrabold">How did it go?</span>
								<div
									role="radiogroup"
									aria-label="How it went"
									className="grid grid-cols-2 gap-2"
								>
									{OUTCOMES.map((o) => (
										<Choice
											key={o}
											checked={outcome === o}
											onClick={() => {
												setOutcome(o)
												setError('')
											}}
										>
											{OUTCOME_LABELS[o]}
											{caller !== null && (
												<span className="text-xs font-bold">
													{outcomeEffect(game, caller, o)}
												</span>
											)}
										</Choice>
									))}
								</div>
							</div>
						</>
					) : (
						<div className="grid grid-cols-2 gap-3">
							{game.teams.map((team, t) => (
								<div key={team.id} className="grid gap-1.5">
									<Label htmlFor={`euchre-hand-${t}`} className="min-w-0">
										<span
											aria-hidden="true"
											className="size-3.5 shrink-0 rounded-full border-2 border-ink"
											style={{ background: playerColor(team.colorIndex) }}
										/>
										<span className="truncate">{team.name}</span>
									</Label>
									<Input
										id={`euchre-hand-${t}`}
										type="number"
										inputMode="numeric"
										min={MIN_HAND_POINTS}
										max={MAX_HAND_POINTS}
										step={1}
										autoComplete="off"
										autoFocus={t === 0}
										placeholder="0"
										value={points[t]}
										onChange={(e) => {
											setPoints(
												(prev) =>
													prev.map((p, i) =>
														i === t ? e.target.value : p,
													) as [string, string],
											)
											setError('')
										}}
									/>
								</div>
							))}
						</div>
					)}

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
