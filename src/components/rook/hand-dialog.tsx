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
	handPoints,
	madeBid,
	POINT_STEP,
	type RookGame,
	type RookHand,
} from '@/stores/rook-store'
import { PencilLineIcon, PlusIcon } from 'lucide-react'
import { useState, type ReactNode, type SubmitEvent } from 'react'

type Params = {
	game: RookGame
	/** The hand to fix, counting from 1. Leave out to log the next hand. */
	hand?: number
	className?: string
}

const toNumber = parseNumberInput

const formatDelta = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0')

/** A chunky toggle button for picking the team that won the bid. */
const Choice = ({
	checked,
	onClick,
	children,
	color,
}: {
	checked: boolean
	onClick: () => void
	children: ReactNode
	color: string
}) => (
	<button
		type="button"
		role="radio"
		aria-checked={checked}
		onClick={onClick}
		style={checked ? { background: color } : undefined}
		className={cn(
			'flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-xl border-3 border-ink px-3 py-1.5 text-left font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
			checked ? 'text-ink shadow-[3px_3px_0_var(--ink)]' : 'bg-card',
		)}
	>
		{children}
	</button>
)

/**
 * Logs a hand, or fixes or deletes one: who won the bid, what they bid and
 * the counter points they took. Either team's points can be typed in; the
 * other team's are the rest of the deck.
 */
const HandDialog = ({ game, hand, className }: Params) => {
	const isEdit = hand !== undefined
	const number = hand ?? game.hands.length + 1

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [bidder, setBidder] = useState<0 | 1 | null>(null)
	const [bid, setBid] = useState<string>('')
	const [points, setPoints] = useState<[string, string]>(['', ''])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const handleOpenChange = (open: boolean) => {
		if (open) {
			const saved = isEdit ? game.hands[number - 1] : undefined
			if (saved) {
				const others = game.deck - saved.points
				setBidder(saved.bidder)
				setBid(String(saved.bid))
				setPoints(
					saved.bidder === 0
						? [String(saved.points), String(others)]
						: [String(others), String(saved.points)],
				)
			} else {
				setBidder(null)
				setBid('')
				setPoints(['', ''])
			}
			setError('')
			setConfirmDelete(false)
		}
		setIsOpen(open)
	}

	/** Typing one team's points fills in the other's: together they're the whole deck. */
	const changePoints = (t: number, value: string) => {
		const n = toNumber(value)
		const other = value.trim() === '' || Number.isNaN(n) ? '' : String(game.deck - n)
		setPoints(t === 0 ? [value, other] : [other, value])
		setError('')
	}

	const entry = (): RookHand | null => {
		if (bidder === null || bid.trim() === '' || points[bidder].trim() === '') return null
		const parsed = { bidder, bid: toNumber(bid), points: toNumber(points[bidder]) }
		return Number.isNaN(parsed.bid) || Number.isNaN(parsed.points) ? null : parsed
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		if (bidder === null) return setError('Pick the team that won the bid.')
		if (bid.trim() === '') return setError('Type in the winning bid.')
		if (points[0].trim() === '' && points[1].trim() === '') {
			return setError('Type in the points one team took.')
		}
		const result = entry()
		if (!result) return setError('Points and bids are whole numbers.')

		try {
			if (isEdit) editHand(number, result, game.id)
			else addHand(result, game.id)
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

	const parsed = entry()
	// Only preview a hand that could really happen; saving explains anything else.
	const preview =
		parsed &&
		parsed.bid % POINT_STEP === 0 &&
		parsed.points % POINT_STEP === 0 &&
		parsed.bid >= game.minBid &&
		parsed.bid <= game.deck &&
		parsed.points >= 0 &&
		parsed.points <= game.deck
			? parsed
			: null
	const previewPoints = preview && handPoints(preview, game.deck)

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Fix or delete hand ${number}`}
							className={cn(
								'inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-ink bg-card px-2 py-0.5 font-black tabular-nums outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
								className,
							)}
						>
							{number}
							<PencilLineIcon className="size-3.5" />
						</button>
					) : (
						<Button size="lg" className={className}>
							<PlusIcon />
							Log hand {number}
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
								? 'Change the bid or the points, or delete it if it shouldn’t count.'
								: `Who won the bid, what they bid, and the counters each team took (${game.deck} in all).`}
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-2">
						<span className="text-sm font-extrabold">Who won the bid?</span>
						<div
							role="radiogroup"
							aria-label="Who won the bid"
							className="grid grid-cols-2 gap-2"
						>
							{game.teams.map((team, t) => (
								<Choice
									key={team.id}
									checked={bidder === t}
									color={playerColor(team.colorIndex)}
									onClick={() => {
										setBidder(t as 0 | 1)
										setError('')
									}}
								>
									<span
										aria-hidden="true"
										className="size-3.5 shrink-0 rounded-full border-2 border-ink"
										style={{ background: playerColor(team.colorIndex) }}
									/>
									<span className="truncate">{team.name}</span>
								</Choice>
							))}
						</div>
					</div>

					<div className="grid gap-1.5">
						<Label htmlFor="rook-bid">Winning bid</Label>
						<Input
							id="rook-bid"
							type="number"
							inputMode="numeric"
							min={game.minBid}
							max={game.deck}
							step={POINT_STEP}
							autoComplete="off"
							placeholder={String(game.minBid)}
							value={bid}
							onChange={(e) => {
								setBid(e.target.value)
								setError('')
							}}
						/>
						<span className="text-xs font-bold text-muted-foreground">
							In 5s, from {game.minBid} to {game.deck}.
						</span>
					</div>

					<fieldset className="grid gap-1.5">
						<legend className="mb-1.5 text-sm font-extrabold">
							Counter points taken
						</legend>
						<div className="grid grid-cols-2 gap-3">
							{game.teams.map((team, t) => (
								<div key={team.id} className="grid gap-1.5">
									<Label htmlFor={`rook-points-${t}`} className="min-w-0">
										<span
											aria-hidden="true"
											className="size-3.5 shrink-0 rounded-full border-2 border-ink"
											style={{ background: playerColor(team.colorIndex) }}
										/>
										<span className="truncate">{team.name}</span>
									</Label>
									<Input
										id={`rook-points-${t}`}
										type="number"
										inputMode="numeric"
										min={0}
										max={game.deck}
										step={POINT_STEP}
										autoComplete="off"
										placeholder="0"
										value={points[t]}
										onChange={(e) => changePoints(t, e.target.value)}
									/>
								</div>
							))}
						</div>
						<span className="text-xs font-bold text-muted-foreground">
							Type either one. The other team took the rest.
						</span>
					</fieldset>

					{preview && previewPoints && (
						<p
							aria-live="polite"
							className="rounded-xl border-3 border-ink bg-background px-3 py-2 text-sm font-extrabold"
						>
							{madeBid(preview)
								? `Made it! ${game.teams[preview.bidder].name} ${formatDelta(previewPoints[preview.bidder])}`
								: `Set! ${game.teams[preview.bidder].name} ${formatDelta(previewPoints[preview.bidder])}`}
							{`, ${game.teams[1 - preview.bidder].name} ${formatDelta(previewPoints[1 - preview.bidder])}`}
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
