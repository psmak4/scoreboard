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
import { scoreRound, type RoundEntry, type RoundGameConfig } from '@/lib/round-games'
import { cn, parseNumberInput } from '@/lib/utils'
import {
	addRound,
	deleteRound,
	editRound,
	playersInRound,
	type RoundGame,
} from '@/stores/round-game-store'
import { PlusIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type Params = {
	config: RoundGameConfig
	game: RoundGame
	/** The hand to edit, counting from 1. Leave out to score a new hand. */
	round?: number
	disabled?: boolean
	className?: string
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** The question over the player picker. */
const winnerQuestionFor = (config: RoundGameConfig) =>
	config.entry === 'single'
		? 'Who scored?'
		: config.entry === 'stockpile' || config.entry === 'tally'
			? 'Who emptied their stockpile?'
			: 'Who went out?'

/** Scores a new hand, or fixes or deletes an old one when `round` is given. */
const RoundDialog = ({ config, game, round, disabled = false, className }: Params) => {
	const isEdit = round !== undefined
	const handNumber = round ?? game.rounds.length + 1
	const players = isEdit ? playersInRound(game, round) : game.players
	const Hand = capitalize(config.handWord)
	const winnerQuestion = winnerQuestionFor(config)

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [winnerId, setWinnerId] = useState<string>('')
	const [values, setValues] = useState<Record<string, string>>({})
	const [doubled, setDoubled] = useState<boolean>(false)
	/** Cards tapped into each hand, by player id; missing or null while typed. */
	const [tapped, setTapped] = useState<Record<string, CardCounts | null>>({})
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		const existing = isEdit ? game.rounds[round - 1] : undefined
		setWinnerId(existing?.winnerId ?? '')
		setValues(
			Object.fromEntries(
				players.map((p) => {
					const v = existing?.points[p.id]
					// A zero-sum winner's rack is 0 unless the pool ran out; prefill it.
					return [p.id, v === undefined ? '' : String(v)]
				}),
			),
		)
		setDoubled(existing?.doubled ?? false)
		setTapped({})
		setError('')
		setConfirmDelete(false)
	}

	/** Which players get a number field, given who went out. */
	const inputPlayers = players.filter((p) => {
		if (!winnerId) return false
		if (config.entry === 'collect' || config.entry === 'stockpile') return p.id !== winnerId
		if (config.entry === 'single') return p.id === winnerId
		if (config.entry === 'tally') return false
		return true
	})

	const deck = config.cards
	// Only the hands still being scored share the deck; the winner's went out.
	const pool = poolCounts(inputPlayers.map((p) => tapped[p.id]))

	const setValue = (playerId: string, value: string) => {
		setValues((prev) => ({ ...prev, [playerId]: value }))
		setError('')
	}

	const setCards = (playerId: string, counts: CardCounts | null) => {
		setTapped((prev) => ({ ...prev, [playerId]: counts }))
		if (counts && deck) setValue(playerId, String(cardTotal(deck, counts)))
	}

	const parseEntry = (): RoundEntry | string => {
		if (!winnerId) return `${winnerQuestion.replace('?', '.').replace('Who', 'Pick who')}`
		const points: Record<string, number> = {}
		for (const p of inputPlayers) {
			const raw = (values[p.id] ?? '').trim()
			// The zero-sum winner usually has an empty rack, so blank means 0 for them.
			if (raw === '' && config.entry === 'zero-sum' && p.id === winnerId) {
				points[p.id] = 0
				continue
			}
			const n = parseNumberInput(raw)
			if (!Number.isInteger(n)) return 'Enter a whole number for every player.'
			points[p.id] = n
		}
		return { winnerId, points, doubled }
	}

	const preview = (() => {
		const entry = parseEntry()
		if (typeof entry === 'string') return null
		const winner = players.find((p) => p.id === winnerId)
		if (!winner) return null
		if (config.entry === 'tally') return `${winner.name} wins the ${config.handWord}`
		const scores = scoreRound(config, entry)
		const total = scores[winnerId] ?? 0
		if (config.entry === 'stockpile' && config.stockpile) {
			// Show the sum, e.g. "25 + 5 × 19", so a miscount is easy to spot.
			const cards = Object.values(entry.points).reduce((sum, n) => sum + n, 0)
			const { base, perCard } = config.stockpile
			return `${winner.name} scores ${total} (${base} + ${perCard} × ${cards} ${cards === 1 ? 'card' : 'cards'})`
		}
		return `${winner.name} scores ${total}`
	})()

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		const entry = parseEntry()
		if (typeof entry === 'string') {
			setError(entry)
			return
		}

		try {
			if (isEdit) editRound(config, round, entry, game.id)
			else addRound(config, entry, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleDelete = () => {
		if (!isEdit) return
		if (!confirmDelete) {
			setConfirmDelete(true)
			return
		}
		deleteRound(config, round, game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	const fieldLabel = (playerId: string) => {
		if (config.entry === 'single') return config.pointsLabel
		if (config.entry === 'zero-sum' && playerId === winnerId) {
			return `${config.pointsLabel} (0 unless the pool ran out)`
		}
		return config.pointsLabel
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Edit ${config.handWord} ${round}`}
							title={`Edit ${config.handWord} ${round}`}
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none hover:decoration-solid focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							{Hand.charAt(0)}
							{round}
						</button>
					) : (
						<Button
							size="lg"
							className={className}
							disabled={disabled || game.players.length < config.minPlayers}
						>
							<PlusIcon className="size-6" strokeWidth={3} />
							Score {config.handWord} {handNumber}
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? `Edit ${config.handWord} ${round}` : `${Hand} ${handNumber}`}
						</DialogTitle>
						<DialogDescription>{config.entryHint}</DialogDescription>
					</DialogHeader>

					<fieldset className="grid gap-2">
						<legend className="mb-2 text-sm font-extrabold">{winnerQuestion}</legend>
						<div className="flex flex-wrap gap-2">
							{players.map((player) => (
								<label
									key={player.id}
									className={cn(
										'inline-flex cursor-pointer items-center gap-2 rounded-xl border-3 border-ink px-3 py-1.5 font-extrabold shadow-[2px_2px_0_var(--ink)] has-focus-visible:ring-4 has-focus-visible:ring-ring/60',
										winnerId === player.id ? 'bg-sun' : 'bg-card',
									)}
								>
									<input
										type="radio"
										name="winner"
										value={player.id}
										checked={winnerId === player.id}
										onChange={() => {
											setWinnerId(player.id)
											setError('')
										}}
										className="sr-only"
									/>
									<span
										aria-hidden="true"
										className="size-4 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</label>
							))}
						</div>
					</fieldset>

					{inputPlayers.length > 0 && (
						<FieldGroup>
							{inputPlayers.map((player) => (
								<Field key={player.id}>
									<Label htmlFor={`points-${player.id}`}>
										<span
											aria-hidden="true"
											className="size-4 rounded-full border-2 border-ink"
											style={{ background: playerColor(player.colorIndex) }}
										/>
										{player.name}
										<span className="font-bold text-muted-foreground">
											· {fieldLabel(player.id)}
										</span>
									</Label>
									<div className="flex gap-2">
										{tapped[player.id] ? (
											<output
												id={`points-${player.id}`}
												className="flex h-12 min-w-0 flex-1 items-center rounded-xl border-3 border-ink bg-card px-3 font-heading text-2xl tabular-nums"
											>
												{values[player.id]}
											</output>
										) : (
											<Input
												id={`points-${player.id}`}
												name={`points-${player.id}`}
												type="number"
												inputMode="numeric"
												min={0}
												max={config.maxPoints}
												step={1}
												autoComplete="off"
												className="min-w-0 flex-1"
												placeholder={
													config.entry === 'zero-sum' &&
													player.id === winnerId
														? '0'
														: undefined
												}
												value={values[player.id] ?? ''}
												onChange={(e) =>
													setValue(player.id, e.target.value)
												}
											/>
										)}
										{deck && (
											<TapCardsToggle
												pressed={Boolean(tapped[player.id])}
												label={`${player.name}’s hand`}
												onPressedChange={(on) =>
													setCards(player.id, on ? {} : null)
												}
											/>
										)}
									</div>
									{deck && tapped[player.id] && (
										<CardPicker
											deck={deck}
											counts={tapped[player.id] ?? {}}
											pool={pool}
											label={`${player.name}’s hand`}
											onChange={(counts) => setCards(player.id, counts)}
										/>
									)}
								</Field>
							))}
						</FieldGroup>
					)}

					{config.canDouble && winnerId && (
						<label className="flex cursor-pointer items-start gap-3 font-bold">
							<input
								type="checkbox"
								checked={doubled}
								onChange={(e) => setDoubled(e.target.checked)}
								className="mt-1 size-5 accent-ink"
							/>
							<span>
								Went rummy
								<span className="block text-sm text-muted-foreground">
									Melded every card in one turn, so the hand counts double.
								</span>
							</span>
						</label>
					)}

					{preview && (
						<p className="rounded-xl border-2 border-ink bg-background px-3 py-2 font-extrabold">
							{preview}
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
								{confirmDelete ? 'Yes, delete it' : `Delete ${config.handWord}`}
							</Button>
						)}
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">
								{isEdit ? 'Save' : `Save ${config.handWord}`}
							</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RoundDialog
