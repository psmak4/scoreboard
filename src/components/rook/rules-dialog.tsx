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
import {
	DECKS,
	MAX_TARGET_SCORE,
	MIN_TARGET_SCORE,
	POINT_STEP,
	setRules,
	type RookDeck,
	type RookGame,
} from '@/stores/rook-store'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type Params = {
	game: RookGame
}

const TARGET_PRESETS = [300, 500, 1000]

const toNumber = parseNumberInput

/** The deck (how many points a hand holds), the lowest bid and the target. */
const RulesDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [deck, setDeck] = useState<RookDeck>(game.deck)
	const [minBid, setMinBid] = useState<string>('')
	const [target, setTarget] = useState<string>('')
	const [error, setError] = useState<string>('')
	const deckLocked = game.hands.length > 0

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setDeck(game.deck)
			setMinBid(String(game.minBid))
			setTarget(String(game.targetScore))
			setError('')
		}
		setIsOpen(open)
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			setRules({ targetScore: toNumber(target), deck, minBid: toNumber(minBid) }, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change deck, bids and target">
						<SlidersHorizontalIcon />
						To {game.targetScore}
					</Button>
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Table rules</DialogTitle>
						<DialogDescription>
							Set these up the way your table plays. New games start with the rules
							you used last.
						</DialogDescription>
					</DialogHeader>

					<fieldset className="grid gap-2">
						<legend className="mb-2 text-sm font-extrabold">Points in a hand</legend>
						<div role="radiogroup" aria-label="Points in a hand" className="grid gap-2">
							{DECKS.map((d) => {
								const checked = deck === d.points
								return (
									<button
										key={d.points}
										type="button"
										role="radio"
										aria-checked={checked}
										disabled={deckLocked && !checked}
										onClick={() => {
											setDeck(d.points)
											// Keep the lowest bid sensible for the new deck.
											setMinBid(String(d.minBid))
											setError('')
										}}
										className={cn(
											'flex cursor-pointer flex-col items-start rounded-xl border-3 border-ink px-3 py-2 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-50',
											checked
												? 'bg-primary text-primary-foreground shadow-[3px_3px_0_var(--ink)]'
												: 'bg-card',
										)}
									>
										<span className="font-extrabold">{d.label}</span>
										<span className="text-xs font-bold">{d.hint}</span>
									</button>
								)
							})}
						</div>
						{deckLocked && (
							<span className="text-xs font-bold text-muted-foreground">
								The deck is set once a hand is logged.
							</span>
						)}
					</fieldset>

					<div className="grid gap-2">
						<Label htmlFor="rook-min-bid">Lowest bid</Label>
						<Input
							id="rook-min-bid"
							type="number"
							inputMode="numeric"
							min={POINT_STEP}
							max={deck}
							step={POINT_STEP}
							autoComplete="off"
							value={minBid}
							onChange={(e) => {
								setMinBid(e.target.value)
								setError('')
							}}
						/>
						<span className="text-xs font-bold text-muted-foreground">
							Official rules open at 70. Bids then go up in 5s.
						</span>
					</div>

					<div className="grid gap-2">
						<Label htmlFor="rook-target">Play to</Label>
						<Input
							id="rook-target"
							type="number"
							inputMode="numeric"
							min={MIN_TARGET_SCORE}
							max={MAX_TARGET_SCORE}
							step={1}
							autoComplete="off"
							value={target}
							onChange={(e) => {
								setTarget(e.target.value)
								setError('')
							}}
						/>
						<div className="flex flex-wrap gap-2">
							{TARGET_PRESETS.map((preset) => (
								<Button
									key={preset}
									type="button"
									size="xs"
									variant={String(preset) === target ? 'default' : 'outline'}
									onClick={() => {
										setTarget(String(preset))
										setError('')
									}}
								>
									{preset}
								</Button>
							))}
						</div>
					</div>

					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Save</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RulesDialog
