import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { playerColor } from '@/lib/player-colors'
import {
	clearScore,
	getCategory,
	MAX_DICE_SUM,
	MIN_DICE_SUM,
	setScore,
	type CategoryId,
	type YahtzeePlayer,
} from '@/stores/yahtzee-store'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	gameId: string
	/** The box being scored; the dialog is closed while this is null. */
	target: { player: YahtzeePlayer; categoryId: CategoryId } | null
	onClose: () => void
}

/**
 * Scores one box on one player's card, in as few taps as the box allows:
 * a dice count for Ones to Sixes, one button for the fixed-score boxes, and
 * the dice total for the kinds and Chance. Filled boxes can be changed or emptied.
 */
const ScoreBoxDialog = ({ gameId, target, onClose }: Params) => {
	const [sum, setSum] = useState<string>('')
	const [error, setError] = useState<string>('')
	const [shownFor, setShownFor] = useState<string | null>(null)

	// Start fresh each time a different box opens.
	const targetKey = target ? `${target.player.id}:${target.categoryId}` : null
	if (targetKey !== shownFor) {
		setShownFor(targetKey)
		const current = target?.player.scores[target.categoryId]
		setSum(current ? String(current) : '')
		setError('')
	}

	if (!target) {
		return null
	}

	const { player, categoryId } = target
	const category = getCategory(categoryId)
	const current = player.scores[categoryId]
	const isFilled = current !== undefined

	const save = (score: number) => {
		try {
			setScore(player.id, categoryId, score, gameId)
			onClose()
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleClear = () => {
		try {
			clearScore(player.id, categoryId, gameId)
			onClose()
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleSumChange = (e: ChangeEvent<HTMLInputElement>) => {
		setSum(e.target.value)
		setError('')
	}

	const handleSumSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		const parsed = parseNumberInput(sum)
		if (!Number.isInteger(parsed)) {
			setError(`Enter the total of all five dice, from ${MIN_DICE_SUM} to ${MAX_DICE_SUM}.`)
			return
		}
		save(parsed)
	}

	const face = category.value ?? 0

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
						<span className="truncate">
							{player.name} · {category.name}
						</span>
					</DialogTitle>
					<DialogDescription>
						{category.hint}
						{isFilled && ` Now ${current === 0 ? 'scratched' : current}.`}
					</DialogDescription>
				</DialogHeader>

				{category.kind === 'count' && (
					<div className="space-y-2">
						<p className="text-sm font-extrabold">
							How many {category.name.toLowerCase()} did they keep?
						</p>
						<div className="grid grid-cols-3 gap-3">
							{Array.from({ length: 6 }, (_, count) => {
								const score = count * face
								const isCurrent = current === score
								return (
									<Button
										key={count}
										variant={isCurrent ? 'secondary' : 'outline'}
										aria-pressed={isCurrent}
										className="h-16 flex-col gap-0"
										onClick={() => save(score)}
									>
										<span className="font-heading text-2xl leading-none">
											{count === 0 ? '✕' : `${count}×`}
										</span>
										<span className="text-xs">
											{count === 0
												? 'Scratch'
												: `${score} ${score === 1 ? 'pt' : 'pts'}`}
										</span>
									</Button>
								)
							})}
						</div>
					</div>
				)}

				{category.kind === 'fixed' && (
					<div className="grid grid-cols-2 gap-3">
						<Button
							variant={current === 0 ? 'secondary' : 'outline'}
							aria-pressed={current === 0}
							className="h-16"
							onClick={() => save(0)}
						>
							Scratch · 0
						</Button>
						<Button
							variant={current === face ? 'secondary' : 'default'}
							aria-pressed={current === face}
							className="h-16 font-heading text-2xl font-normal tracking-wide"
							onClick={() => save(face)}
						>
							Score {face}
						</Button>
					</div>
				)}

				{category.kind === 'sum' && (
					<form onSubmit={handleSumSubmit} className="space-y-3">
						<Field>
							<Label htmlFor="dice-sum">Total of all five dice</Label>
							<div className="flex gap-3">
								<Input
									id="dice-sum"
									name="dice-sum"
									type="number"
									inputMode="numeric"
									step={1}
									autoComplete="off"
									autoFocus
									className="h-14 text-xl"
									value={sum}
									onChange={handleSumChange}
								/>
								<Button type="submit" className="h-14 px-6">
									Save
								</Button>
							</div>
						</Field>
						{category.canScratch && (
							<Button
								type="button"
								variant={current === 0 ? 'secondary' : 'outline'}
								aria-pressed={current === 0}
								className="w-full"
								onClick={() => save(0)}
							>
								Scratch · 0
							</Button>
						)}
					</form>
				)}

				{error && (
					<p role="alert" className="text-sm font-bold text-destructive">
						{error}
					</p>
				)}

				{isFilled && (
					<button
						type="button"
						onClick={handleClear}
						className="justify-self-start rounded-md text-sm font-extrabold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
					>
						Empty this box
					</button>
				)}
			</DialogContent>
		</Dialog>
	)
}

export default ScoreBoxDialog
