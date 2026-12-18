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
import { NumberChips } from '@/components/skull-king/number-chips'
import { playerColor } from '@/lib/player-colors'
import {
	cardsForRound,
	clearBids,
	pendingBids,
	setBids,
	type SkullKingGame,
} from '@/stores/skull-king-store'
import { HandIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type Params = {
	game: SkullKingGame
	round: number
	className?: string
}

/**
 * Writes down everyone's bids once the fists open, before the round is
 * played, so nobody has to remember them. Scoring the round fills them in.
 */
const BidsDialog = ({ game, round, className }: Params) => {
	const cards = cardsForRound(game, round)
	const saved = pendingBids(game)

	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [bids, setBidsForm] = useState<(number | undefined)[]>([])
	const [error, setError] = useState<string>('')

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setBidsForm(game.players.map((_, i) => saved?.[i]))
			setError('')
		}
		setIsOpen(open)
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		const missing = bids.findIndex((b) => b === undefined)
		if (missing >= 0) {
			setError(`Tap ${game.players[missing].name}’s bid.`)
			return
		}
		try {
			setBids(bids as number[], game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const total = bids.reduce<number>((sum, b) => sum + (b ?? 0), 0)

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button
						size="lg"
						variant={saved ? 'outline' : 'secondary'}
						className={className}
						disabled={game.players.length < 2}
					>
						<HandIcon className="size-5" strokeWidth={2.5} />
						{saved ? 'Change bids' : 'Enter bids'}
					</Button>
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Round {round} bids</DialogTitle>
						<DialogDescription>
							Yo-ho-ho! Tap what each pirate bid with {cards}{' '}
							{cards === 1 ? 'card' : 'cards'} in hand. You’ll add the tricks after
							the round.
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-4">
						{game.players.map((player, index) => (
							<div key={player.id} className="grid gap-1.5">
								<span className="flex items-center gap-2 text-sm font-black">
									<span
										aria-hidden="true"
										className="size-3.5 rounded-full border-2 border-ink"
										style={{ background: playerColor(player.colorIndex) }}
									/>
									{player.name}
								</span>
								<NumberChips
									label={`${player.name}’s bid`}
									max={cards}
									value={bids[index]}
									onChange={(bid) => {
										setBidsForm((prev) =>
											prev.map((b, i) => (i === index ? bid : b)),
										)
										setError('')
									}}
								/>
							</div>
						))}
					</div>
					<p className="text-sm font-bold text-muted-foreground" aria-live="polite">
						{total} bid for {cards} {cards === 1 ? 'trick' : 'tricks'}
						{total > cards
							? ': somebody’s going down.'
							: total < cards
								? ': tricks to spare.'
								: ': spot on.'}
					</p>
					{error && (
						<p role="alert" className="text-destructive text-sm font-bold">
							{error}
						</p>
					)}
					<DialogFooter className={saved ? 'sm:justify-between' : undefined}>
						{saved && (
							<Button
								type="button"
								variant="outline"
								onClick={() => {
									clearBids(game.id)
									setIsOpen(false)
								}}
							>
								Clear bids
							</Button>
						)}
						<div className="flex flex-col-reverse gap-2 sm:flex-row">
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
							<Button type="submit">Save bids</Button>
						</div>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default BidsDialog
