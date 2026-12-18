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
import { Counter, NumberChips, Toggle } from '@/components/skull-king/number-chips'
import { cn } from '@/lib/utils'
import { playerColor } from '@/lib/player-colors'
import {
	BONUS_LIMITS,
	BONUS_POINTS,
	addRound,
	cardsForRound,
	deleteLastRound,
	editRound,
	entryScore,
	hasBonus,
	pendingBids,
	validateRound,
	type SkullKingBonus,
	type SkullKingEntry,
	type SkullKingGame,
} from '@/stores/skull-king-store'
import { CheckIcon, PlusIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type Params = {
	game: SkullKingGame
	/** The round to fix, counting from 1. Leave it out to score the next round. */
	round?: number
	className?: string
}

type Row = {
	bid?: number
	tricks?: number
	bonus: SkullKingBonus
	cannonball: boolean
	/** The bonus counters are open. */
	showBonus: boolean
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n))

/**
 * Scores the next round, or (given `round`) fixes one already scored: each
 * player's bid and tricks as tapped numbers, and the bonus cards they
 * captured. Bids saved before play come in filled. Only the last round can be
 * deleted, since each round's deal follows from its place in the game.
 */
const RoundDialog = ({ game, round, className }: Params) => {
	const isEdit = round !== undefined
	const roundNumber = round ?? game.dealt.length + 1
	const cards = cardsForRound(game, roundNumber)
	const canDelete = isEdit && round === game.dealt.length
	const rascal = game.scoring === 'rascal'

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [rows, setRows] = useState<Row[]>([])
	const [error, setError] = useState<string>('')
	const [confirmDelete, setConfirmDelete] = useState<boolean>(false)

	const resetForm = () => {
		const bids = pendingBids(game)
		setRows(
			game.players.map((p, i) => {
				const entry = isEdit ? p.rounds[roundNumber - 1] : undefined
				return {
					bid: entry?.bid ?? bids?.[i],
					tricks: entry?.tricks,
					bonus: entry?.bonus ?? {},
					cannonball: entry?.cannonball ?? false,
					showBonus: hasBonus(entry?.bonus),
				}
			}),
		)
		setError('')
		setConfirmDelete(false)
	}

	const update = (index: number, change: Partial<Row>) => {
		setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...change } : r)))
		setError('')
	}

	const updateBonus = (index: number, change: Partial<SkullKingBonus>) =>
		setRows((prev) =>
			prev.map((r, i) => (i === index ? { ...r, bonus: { ...r.bonus, ...change } } : r)),
		)

	const toEntries = (): SkullKingEntry[] | null => {
		const missing = rows.findIndex((r) => r.bid === undefined || r.tricks === undefined)
		if (missing >= 0) {
			const name = game.players[missing].name
			setError(
				rows[missing].bid === undefined
					? `Tap ${name}’s bid.`
					: `Tap how many tricks ${name} took.`,
			)
			return null
		}
		return rows.map((r) => ({
			bid: r.bid!,
			tricks: r.tricks!,
			bonus: r.bonus,
			cannonball: r.cannonball,
		}))
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		const entries = toEntries()
		if (!entries) return
		try {
			validateRound(entries, cards, game)
			if (isEdit) editRound(roundNumber, entries, game.id)
			else addRound(entries, game.id)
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
		deleteLastRound(game.id)
		setIsOpen(false)
	}

	const handleOpenChange = (open: boolean) => {
		if (open) resetForm()
		setIsOpen(open)
	}

	const idPrefix = isEdit ? `edit-${roundNumber}` : 'score'
	const cardsLabel = `${cards} ${cards === 1 ? 'card' : 'cards'}`

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					isEdit ? (
						<button
							type="button"
							aria-label={`Edit round ${roundNumber}, ${cardsLabel}`}
							title={`Edit round ${roundNumber}`}
							className="cursor-pointer rounded-md px-1 font-black underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
						>
							{roundNumber}
						</button>
					) : (
						<Button size="lg" className={className} disabled={game.players.length < 2}>
							<PlusIcon className="size-6" strokeWidth={3} />
							Score round {roundNumber}
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>
							{isEdit ? 'Edit round' : 'Round'} {roundNumber}: {cardsLabel}
						</DialogTitle>
						<DialogDescription>
							{isEdit
								? `Fix a bid, the tricks or a bonus${canDelete ? ', or delete the round if it shouldn’t count' : ''}.`
								: 'Tap each pirate’s bid and the tricks they took. Made it exactly? Add any bonus cards they captured.'}
						</DialogDescription>
					</DialogHeader>

					{game.players.map((player, index) => {
						const row = rows[index]
						if (!row) return null
						const prefix = `${idPrefix}-${index}`
						const score =
							row.bid !== undefined && row.tricks !== undefined
								? entryScore(
										{ ...row, bid: row.bid, tricks: row.tricks },
										cards,
										game.scoring,
										game.cannonball,
									)
								: null
						const made = row.bid !== undefined && row.bid === row.tricks

						return (
							<fieldset
								key={player.id}
								className="grid gap-3 rounded-2xl border-3 border-ink p-3"
								style={{
									background: `color-mix(in oklab, ${playerColor(player.colorIndex)} 22%, var(--card))`,
								}}
							>
								<legend className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-2.5 py-0.5 text-sm font-black">
									<span
										aria-hidden="true"
										className="size-3.5 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</legend>
								<div className="grid gap-1">
									<div className="flex items-end justify-between gap-2">
										<span className="text-xs font-extrabold">Bid</span>
										<output
											aria-label={`${player.name}’s round score`}
											className={cn(
												'font-heading text-2xl leading-none tabular-nums',
												score === null && 'text-foreground/40',
											)}
										>
											{score === null ? '–' : signed(score)}
										</output>
									</div>
									<NumberChips
										label={`${player.name}’s bid`}
										max={cards}
										value={row.bid}
										onChange={(bid) => update(index, { bid })}
									/>
								</div>
								<div className="grid gap-1">
									<div className="flex items-center justify-between gap-2">
										<span className="text-xs font-extrabold">Tricks won</span>
										<Button
											type="button"
											size="xs"
											variant={made ? 'default' : 'outline'}
											disabled={row.bid === undefined}
											aria-label={`${player.name} made their bid`}
											onClick={() => update(index, { tricks: row.bid })}
										>
											<CheckIcon strokeWidth={3} />
											Made it
										</Button>
									</div>
									<NumberChips
										label={`Tricks ${player.name} won`}
										max={cards}
										value={row.tricks}
										marked={row.bid}
										onChange={(tricks) => update(index, { tricks })}
									/>
								</div>

								{rascal && game.cannonball && (
									<Toggle
										label="Cannonball (15 a card, exact or nothing)"
										on={row.cannonball}
										onChange={(cannonball) => update(index, { cannonball })}
									/>
								)}

								{row.showBonus ? (
									<div className="grid gap-2 rounded-xl border-2 border-ink bg-card p-3">
										<Counter
											id={`${prefix}-fourteens`}
											label={`Yellow, purple, green 14s (${BONUS_POINTS.fourteens})`}
											max={BONUS_LIMITS.fourteens}
											value={row.bonus.fourteens ?? 0}
											onChange={(fourteens) =>
												updateBonus(index, { fourteens })
											}
										/>
										<Toggle
											label={`Black 14 (${BONUS_POINTS.black14})`}
											on={Boolean(row.bonus.black14)}
											onChange={(black14) => updateBonus(index, { black14 })}
										/>
										<Counter
											id={`${prefix}-mermaids`}
											label={`Mermaids taken with a pirate (${BONUS_POINTS.mermaids})`}
											max={BONUS_LIMITS.mermaids}
											value={row.bonus.mermaids ?? 0}
											onChange={(mermaids) =>
												updateBonus(index, { mermaids })
											}
										/>
										<Counter
											id={`${prefix}-pirates`}
											label={`Pirates taken with the Skull King (${BONUS_POINTS.pirates})`}
											max={BONUS_LIMITS.pirates}
											value={row.bonus.pirates ?? 0}
											onChange={(pirates) => updateBonus(index, { pirates })}
										/>
										<Toggle
											label={`Skull King taken with a mermaid (${BONUS_POINTS.skullKing})`}
											on={Boolean(row.bonus.skullKing)}
											onChange={(skullKing) =>
												updateBonus(index, { skullKing })
											}
										/>
										{game.expansion && (
											<Counter
												id={`${prefix}-loot`}
												label={`Loot alliances (${BONUS_POINTS.loot})`}
												max={BONUS_LIMITS.lootPerPlayer}
												value={row.bonus.loot ?? 0}
												onChange={(loot) => updateBonus(index, { loot })}
											/>
										)}
										{row.bid !== undefined &&
											row.tricks !== undefined &&
											!made && (
												<p className="text-sm font-bold text-muted-foreground">
													{rascal &&
													Math.abs(row.bid - row.tricks) === 1 &&
													!row.cannonball
														? 'Off by one, so bonuses count half.'
														: 'Bid missed, so bonuses don’t count this round.'}
												</p>
											)}
									</div>
								) : (
									<Button
										type="button"
										size="sm"
										variant="outline"
										className="justify-self-start"
										onClick={() => update(index, { showBonus: true })}
									>
										<PlusIcon strokeWidth={3} />
										Bonus cards
									</Button>
								)}
							</fieldset>
						)
					})}

					{error && (
						<p role="alert" className="text-destructive text-sm font-bold">
							{error}
						</p>
					)}
					<DialogFooter className={canDelete ? 'sm:justify-between' : undefined}>
						{canDelete && (
							<Button type="button" variant="destructive" onClick={handleDelete}>
								{confirmDelete ? 'Yes, delete it' : 'Delete round'}
							</Button>
						)}
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">{isEdit ? 'Save' : 'Save round'}</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RoundDialog
