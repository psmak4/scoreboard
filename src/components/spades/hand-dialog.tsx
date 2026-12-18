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
import { cn, parseNumberInput } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	addHand,
	deleteHand,
	editHand,
	seatName,
	TRICKS_PER_HAND,
	type SpadesGame,
	type SpadesHand,
	type TeamHand,
} from '@/stores/spades-store'
import { PlusIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type NilKind = 'none' | 'nil' | 'blind'

type SeatForm = { kind: NilKind; tricks: string }

type TeamForm = { bid: string; tricks: string; seats: [SeatForm, SeatForm] }

type Params = {
	game: SpadesGame
	/** The hand to edit, counting from 1. Leave out to score a new hand. */
	hand?: number
	className?: string
}

const NIL_KINDS: { kind: NilKind; label: string }[] = [
	{ kind: 'none', label: 'Bid' },
	{ kind: 'nil', label: 'Nil' },
	{ kind: 'blind', label: 'Blind nil' },
]

const emptyTeam = (): TeamForm => ({
	bid: '',
	tricks: '',
	seats: [
		{ kind: 'none', tricks: '0' },
		{ kind: 'none', tricks: '0' },
	],
})

const toForm = (hand: TeamHand): TeamForm => {
	const seat = (s: number): SeatForm => {
		const nil = hand.nils.find((n) => n.seat === s)
		return nil
			? { kind: nil.blind ? 'blind' : 'nil', tricks: String(nil.tricks) }
			: { kind: 'none', tricks: '0' }
	}
	return { bid: String(hand.bid), tricks: String(hand.tricks), seats: [seat(0), seat(1)] }
}

const toNumber = parseNumberInput

const fromForm = (form: TeamForm): TeamHand => {
	const nilCount = form.seats.filter((s) => s.kind !== 'none').length
	return {
		// Both partners on nil means there's no bid left to make.
		bid: nilCount === 2 ? 0 : toNumber(form.bid),
		tricks: toNumber(form.tricks),
		nils: form.seats.flatMap((s, seat) =>
			s.kind === 'none'
				? []
				: [{ seat, blind: s.kind === 'blind', tricks: toNumber(s.tricks) }],
		),
	}
}

const isTrickCount = (n: number) => Number.isInteger(n) && n >= 0 && n <= TRICKS_PER_HAND

/** Scores a new hand, or fixes or deletes an old one when `hand` is given. */
const HandDialog = ({ game, hand, className }: Params) => {
	const isEdit = hand !== undefined
	const number = hand ?? game.hands.length + 1

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [teams, setTeams] = useState<[TeamForm, TeamForm]>([emptyTeam(), emptyTeam()])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const updateTeam = (t: number, update: (form: TeamForm) => TeamForm) => {
		setTeams((prev) => prev.map((f, i) => (i === t ? update(f) : f)) as [TeamForm, TeamForm])
		setError('')
	}

	/** Every trick goes to one team, so typing one team's tricks fills in the other's. */
	const handleTricksChange = (t: number, value: string) => {
		const n = toNumber(value)
		setTeams((prev) => {
			const next = prev.map((f, i) => (i === t ? { ...f, tricks: value } : f)) as [
				TeamForm,
				TeamForm,
			]
			if (isTrickCount(n))
				next[1 - t] = { ...next[1 - t], tricks: String(TRICKS_PER_HAND - n) }
			return next
		})
		setError('')
	}

	const handleSeatChange = (t: number, seat: number, change: Partial<SeatForm>) => {
		updateTeam(t, (f) => ({
			...f,
			seats: f.seats.map((s, i) => (i === seat ? { ...s, ...change } : s)) as [
				SeatForm,
				SeatForm,
			],
		}))
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const parsed = teams.map(fromForm) as SpadesHand
		try {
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
			setTeams(
				existing ? [toForm(existing[0]), toForm(existing[1])] : [emptyTeam(), emptyTeam()],
			)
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
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-4 focus-visible:ring-ring/60"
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
								? "Fix the bids or tricks, or delete the hand if it shouldn't count."
								: 'Enter each team’s bid and the tricks they took. Mark anyone who bid nil.'}
						</DialogDescription>
					</DialogHeader>

					{game.teams.map((team, t) => {
						const form = teams[t]
						const nilCount = form.seats.filter((s) => s.kind !== 'none').length
						const prefix = `team-${t}`

						return (
							<fieldset
								key={team.id}
								className="grid gap-3 rounded-2xl border-3 border-ink p-3"
								style={{
									background: `color-mix(in oklab, ${playerColor(team.colorIndex)} 22%, var(--card))`,
								}}
							>
								<legend className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-2.5 py-0.5 text-sm font-black">
									<span
										aria-hidden="true"
										className="size-3.5 rounded-full border-2 border-ink"
										style={{ background: playerColor(team.colorIndex) }}
									/>
									{team.name}
								</legend>

								<div className="grid grid-cols-2 gap-3">
									<div className="grid gap-1.5">
										<Label htmlFor={`${prefix}-bid`}>Bid</Label>
										<Input
											id={`${prefix}-bid`}
											type="number"
											inputMode="numeric"
											min={0}
											max={TRICKS_PER_HAND}
											step={1}
											autoComplete="off"
											autoFocus={t === 0 && !isEdit}
											disabled={nilCount === 2}
											placeholder={nilCount === 2 ? 'Both nil' : undefined}
											value={nilCount === 2 ? '' : form.bid}
											onChange={(e) =>
												updateTeam(t, (f) => ({
													...f,
													bid: e.target.value,
												}))
											}
										/>
									</div>
									<div className="grid gap-1.5">
										<Label htmlFor={`${prefix}-tricks`}>Tricks taken</Label>
										<Input
											id={`${prefix}-tricks`}
											type="number"
											inputMode="numeric"
											min={0}
											max={TRICKS_PER_HAND}
											step={1}
											autoComplete="off"
											value={form.tricks}
											onChange={(e) => handleTricksChange(t, e.target.value)}
										/>
									</div>
								</div>

								<div className="grid gap-2">
									{form.seats.map((seat, s) => {
										const name = seatName(team, s)
										return (
											<div key={s} className="grid gap-1.5">
												<div className="flex flex-wrap items-center justify-between gap-2">
													<span className="text-sm font-extrabold">
														{name}
													</span>
													<div
														role="radiogroup"
														aria-label={`${name}'s bid`}
														className="flex gap-1"
													>
														{NIL_KINDS.map(({ kind, label }) => (
															<button
																key={kind}
																type="button"
																role="radio"
																aria-checked={seat.kind === kind}
																onClick={() =>
																	handleSeatChange(t, s, {
																		kind,
																		tricks: '0',
																	})
																}
																className={cn(
																	'cursor-pointer rounded-lg border-2 border-ink px-2 py-0.5 text-xs font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
																	seat.kind === kind
																		? 'bg-primary text-primary-foreground'
																		: 'bg-card',
																)}
															>
																{label}
															</button>
														))}
													</div>
												</div>
												{seat.kind !== 'none' && (
													<div className="flex items-center justify-end gap-2">
														<Label
															htmlFor={`${prefix}-nil-${s}`}
															className="text-xs"
														>
															Tricks {name} took (0 = made it)
														</Label>
														<Input
															id={`${prefix}-nil-${s}`}
															type="number"
															inputMode="numeric"
															min={0}
															max={TRICKS_PER_HAND}
															step={1}
															autoComplete="off"
															className="w-20"
															value={seat.tricks}
															onChange={(e) =>
																handleSeatChange(t, s, {
																	tricks: e.target.value,
																})
															}
														/>
													</div>
												)}
											</div>
										)
									})}
									{nilCount === 1 && (
										<p className="text-xs font-bold text-muted-foreground">
											The bid is just the other partner’s. Tricks taken is the
											whole team’s, nil bidder included.
										</p>
									)}
								</div>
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
