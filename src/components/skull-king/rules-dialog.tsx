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
import { Choice, RuleSwitch } from '@/components/game/rule-controls'
import { cn } from '@/lib/utils'
import {
	DEALS,
	DEAL_IDS,
	SCORINGS,
	setSetup,
	setupOf,
	type ScoringId,
	type SkullKingGame,
	type SkullKingSetup,
} from '@/stores/skull-king-store'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type Params = {
	game: SkullKingGame
}

/**
 * The game's setup: which rulebook deal, Skull King's or Rascal's scoring
 * (with cannonballs), and the expansion cards. Set before the first round;
 * after that it only shows what was picked.
 */
const RulesDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [setup, setSetupForm] = useState<SkullKingSetup>(setupOf(game))
	const [error, setError] = useState<string>('')
	const locked = game.dealt.length > 0

	const change = (patch: Partial<SkullKingSetup>) => {
		setSetupForm((prev) => ({ ...prev, ...patch }))
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		if (locked) {
			setIsOpen(false)
			return
		}
		try {
			setSetup(setup, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setSetupForm(setupOf(game))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button
						variant="outline"
						size="sm"
						aria-label="Change the deal and house rules"
					>
						<SlidersHorizontalIcon />
						{DEALS[game.deal].label}
					</Button>
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>House rules</DialogTitle>
						<DialogDescription>
							{locked
								? 'The rules are set once the first round is scored.'
								: 'Set this game up the way your crew plays.'}
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-2">
						<p id="sk-deal-label" className="text-sm font-extrabold">
							Rounds
						</p>
						<div
							role="radiogroup"
							aria-labelledby="sk-deal-label"
							className="grid gap-1.5"
						>
							{DEAL_IDS.map((id) => {
								const on = setup.deal === id
								return (
									<button
										key={id}
										type="button"
										role="radio"
										aria-checked={on}
										disabled={locked}
										onClick={() => change({ deal: id })}
										className={cn(
											'flex items-baseline justify-between gap-3 rounded-xl border-2 border-ink px-3 py-2 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-50',
											on ? 'bg-primary text-primary-foreground' : 'bg-card',
										)}
									>
										<span className="text-sm font-extrabold">
											{DEALS[id].label}
										</span>
										<span className="text-right text-xs font-bold">
											{DEALS[id].hint}
										</span>
									</button>
								)
							})}
						</div>
					</div>

					<div className="space-y-2">
						<p id="sk-scoring-label" className="text-sm font-extrabold">
							Scoring
						</p>
						<div
							role="radiogroup"
							aria-labelledby="sk-scoring-label"
							className="flex flex-wrap gap-2"
						>
							{(Object.keys(SCORINGS) as ScoringId[]).map((id) => (
								<Choice
									key={id}
									role="radio"
									on={setup.scoring === id}
									onClick={() => change({ scoring: id })}
									disabled={locked}
								>
									{SCORINGS[id].label}’s scoring
								</Choice>
							))}
						</div>
						<p className="text-sm font-bold text-muted-foreground">
							{SCORINGS[setup.scoring].hint}
						</p>
					</div>

					{setup.scoring === 'rascal' && (
						<RuleSwitch
							on={setup.cannonball}
							onChange={(cannonball) => change({ cannonball })}
							title="Cannonballs"
							hint="Bet a closed fist: 15 a card for an exact bid, nothing if off at all."
							disabled={locked}
						/>
					)}
					<RuleSwitch
						on={setup.expansion}
						onChange={(expansion) => change({ expansion })}
						title="Loot, Kraken and White Whale"
						hint="Adds loot alliances (20 each), and lets those two sea beasts sink a trick."
						disabled={locked}
					/>

					{error && (
						<p role="alert" className="text-destructive text-sm font-bold">
							{error}
						</p>
					)}
					<DialogFooter>
						{locked ? (
							<DialogClose render={<Button>Done</Button>} />
						) : (
							<>
								<DialogClose render={<Button variant="outline">Cancel</Button>} />
								<Button type="submit">Save</Button>
							</>
						)}
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default RulesDialog
