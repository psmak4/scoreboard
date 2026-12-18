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
import { cn, parseNumberInput } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	addHand,
	deleteHand,
	editHand,
	expectedHandTotal,
	MIN_PLAYERS,
	moonScores,
	type HeartsGame,
} from '@/stores/hearts-store'
import { MoonIcon, PlusIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	game: HeartsGame
	/** The hand to fix, counting from 1; leave out to score the next hand. */
	hand?: number
	className?: string
}

/**
 * Scores a hand of Hearts, or fixes one already scored. Everyone's points are
 * entered as counted at the table; "Shot the moon" fills them in for you.
 */
const HandDialog = ({ game, hand, className }: Params) => {
	const isEdit = hand !== undefined
	const handNumber = hand ?? game.hands + 1
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [scores, setScores] = useState<string[]>([])
	const [moonBy, setMoonBy] = useState<string | null>(null)
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		setScores(game.players.map((p) => (isEdit ? String(p.scores[handNumber - 1] ?? '') : '')))
		setMoonBy(isEdit ? (game.moons[handNumber - 1] ?? null) : null)
		setError('')
		setConfirmDelete(false)
	}

	const handleScoreChange = (index: number) => (e: ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value
		setScores((prev) => prev.map((s, i) => (i === index ? value : s)))
		setError('')
	}

	const handleMoon = (playerId: string) => {
		if (moonBy === playerId) {
			setMoonBy(null)
			setScores(game.players.map(() => ''))
			return
		}
		const index = game.players.findIndex((p) => p.id === playerId)
		setMoonBy(playerId)
		setScores(moonScores(game, index).map(String))
		setError('')
	}

	const parsed = scores.map(parseNumberInput)
	const allEntered = parsed.length > 0 && parsed.every((s) => Number.isInteger(s))
	const sum = parsed.reduce((total, s) => total + (Number.isFinite(s) ? s : 0), 0)
	const expected = expectedHandTotal(game)
	// A running count, so a miscount shows before Save.
	const looksOff = allEntered && moonBy === null && sum !== expected

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		if (!allEntered) {
			setError('Enter a whole-number score for every player. Use 0 for no points.')
			return
		}

		try {
			if (isEdit) editHand(handNumber, parsed, game.id, moonBy)
			else addHand(parsed, game.id, moonBy)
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
		deleteHand(handNumber, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	const trigger = isEdit ? (
		<button
			type="button"
			aria-label={`Edit hand ${handNumber}`}
			title={`Edit hand ${handNumber}`}
			className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
		>
			H{handNumber}
		</button>
	) : (
		<Button size="lg" className={className} disabled={game.players.length < MIN_PLAYERS}>
			<PlusIcon className="size-6" strokeWidth={3} />
			Score hand {handNumber}
		</Button>
	)

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger render={trigger} />
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? `Edit hand ${handNumber}` : `Hand ${handNumber}`}
						</DialogTitle>
						<DialogDescription>
							Enter the points each player took: 1 per heart, 13 for the queen of
							spades
							{game.jackOfDiamonds ? ', −10 for the jack of diamonds' : ''}.
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-2">
						<p className="flex items-center gap-1.5 text-sm font-extrabold">
							<MoonIcon className="size-4" strokeWidth={2.5} aria-hidden="true" />
							Shot the moon?
						</p>
						<div
							className="flex flex-wrap gap-2"
							role="group"
							aria-label="Who shot the moon"
						>
							{game.players.map((player) => {
								const picked = moonBy === player.id
								return (
									<button
										key={player.id}
										type="button"
										aria-pressed={picked}
										onClick={() => handleMoon(player.id)}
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
						{moonBy !== null && (
							<p className="text-sm font-bold text-muted-foreground">
								{game.moonRule === 'others-add'
									? 'Everyone else takes 26.'
									: 'The shooter takes 26 off their score.'}
								{game.jackOfDiamonds &&
									' Then take 10 off whoever took the jack of diamonds.'}
							</p>
						)}
					</div>

					<FieldGroup>
						{game.players.map((player, index) => (
							<Field key={player.id}>
								<Label htmlFor={`hearts-score-${index}`}>
									<span
										aria-hidden="true"
										className="size-4 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
									{moonBy === player.id && (
										<MoonIcon className="size-4" aria-label="shot the moon" />
									)}
								</Label>
								<Input
									id={`hearts-score-${index}`}
									name={`hearts-score-${index}`}
									type="number"
									inputMode="numeric"
									step={1}
									autoComplete="off"
									autoFocus={!isEdit && index === 0}
									value={scores[index] ?? ''}
									onChange={handleScoreChange(index)}
								/>
							</Field>
						))}
					</FieldGroup>

					{looksOff && !error && (
						<p className="rounded-xl border-2 border-ink bg-sun/40 px-3 py-2 text-sm font-bold">
							That adds up to {sum}. Every hand comes to {expected}, so recount before
							you save.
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
