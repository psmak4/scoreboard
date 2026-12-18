import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { playerColor } from '@/lib/player-colors'
import { changeYahtzeeBonuses, YAHTZEE_BONUS, type YahtzeePlayer } from '@/stores/yahtzee-store'
import { MinusIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'

type Params = {
	gameId: string
	/** Whose bonuses are being changed; the dialog is closed while this is null. */
	player: YahtzeePlayer | null
	onClose: () => void
}

/** Counts a player's bonus Yahtzees (+100 each) and reminds them how the joker works. */
const BonusDialog = ({ gameId, player, onClose }: Params) => {
	const [error, setError] = useState<string>('')
	const [shownFor, setShownFor] = useState<string | null>(null)

	if ((player?.id ?? null) !== shownFor) {
		setShownFor(player?.id ?? null)
		setError('')
	}

	if (!player) return null

	const hasYahtzee = player.scores.yahtzee === 50

	const change = (by: 1 | -1) => {
		try {
			changeYahtzeeBonuses(player.id, by, gameId)
			setError('')
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 pr-10">
						<span
							aria-hidden="true"
							className="size-4 shrink-0 rounded-full border-2 border-ink"
							style={{ background: playerColor(player.colorIndex) }}
						/>
						<span className="truncate">{player.name} · Bonus Yahtzees</span>
					</DialogTitle>
					<DialogDescription>
						{hasYahtzee
							? `Each extra Yahtzee is worth ${YAHTZEE_BONUS} more.`
							: player.scores.yahtzee === 0
								? 'The Yahtzee box was scratched, so extra Yahtzees earn no bonus.'
								: 'Bonuses start once the Yahtzee box has 50 in it.'}
					</DialogDescription>
				</DialogHeader>

				<div className="flex items-center justify-between gap-3 rounded-2xl border-3 border-ink bg-background p-3">
					<Button
						variant="outline"
						size="icon-lg"
						aria-label="Take back a bonus Yahtzee"
						disabled={player.yahtzeeBonuses === 0}
						onClick={() => change(-1)}
					>
						<MinusIcon strokeWidth={3} />
					</Button>
					<div className="text-center" aria-live="polite">
						<p className="font-heading text-4xl leading-none tabular-nums">
							{player.yahtzeeBonuses * YAHTZEE_BONUS}
						</p>
						<p className="text-sm font-extrabold">
							{player.yahtzeeBonuses}{' '}
							{player.yahtzeeBonuses === 1 ? 'bonus' : 'bonuses'}
						</p>
					</div>
					<Button
						variant="secondary"
						size="icon-lg"
						aria-label={`Add a bonus Yahtzee (+${YAHTZEE_BONUS})`}
						disabled={!hasYahtzee}
						onClick={() => change(1)}
					>
						<PlusIcon strokeWidth={3} />
					</Button>
				</div>

				{error && (
					<p role="alert" className="text-sm font-bold text-destructive">
						{error}
					</p>
				)}

				<div className="rounded-xl bg-muted p-3 text-sm font-bold">
					<p className="font-extrabold">Then use the roll as a joker:</p>
					<ol className="mt-1 list-decimal space-y-0.5 pl-5">
						<li>Fill the matching upper box if it's open.</li>
						<li>
							If not, fill any lower box. Full house and the straights score full
							value.
						</li>
						<li>If those are full too, scratch an open upper box.</li>
					</ol>
				</div>
			</DialogContent>
		</Dialog>
	)
}

export default BonusDialog
