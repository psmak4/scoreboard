import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { playerColor } from '@/lib/player-colors'
import {
	FARKLES_FOR_PENALTY,
	addTurn,
	type FarkleGame,
	type FarklePlayer,
	type FarkleTally,
} from '@/stores/farkle-store'
import { parseNumberInput } from '@/lib/utils'

const QUICK_ADDS = [50, 100, 500, 1000]

const fmt = (n: number) => n.toLocaleString('en-US')

type Props = {
	game: FarkleGame
	tally: FarkleTally
	/** Whoever is up next in seat order. */
	up: FarklePlayer
}

/**
 * Quick entry for one turn: whose roll it is, the points banked (typed, or
 * added up with the +50 / +100 chips as the dice come up), then Bank or Farkle.
 */
const TurnPanel = ({ game, tally, up }: Props) => {
	const [pickedId, setPickedId] = useState<string | null>(null)
	const [value, setValue] = useState('')
	const [error, setError] = useState('')

	const canRoll = tally.triggeredBy ? tally.finalTurnsLeft : game.players
	const player = canRoll.find((p) => p.id === pickedId) ?? up
	const mine = tally.byPlayer.get(player.id)
	const points = parseNumberInput(value)

	const log = (banked: number) => {
		try {
			addTurn(player.id, banked, game.id)
			setValue('')
			setError('')
			setPickedId(null)
		} catch (e) {
			if (e instanceof Error) setError(e.message)
		}
	}

	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		if (!Number.isInteger(points) || points <= 0) {
			setError('Enter the points banked, or tap Farkle.')
			return
		}
		log(points)
	}

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const add = (n: number) => {
		setValue(String((Number.isFinite(points) ? points : 0) + n))
		setError('')
	}

	const hints: string[] = []
	if (tally.triggeredBy)
		hints.push(
			`Final turn. ${tally.triggeredBy.name} is on ${fmt(tally.byPlayer.get(tally.triggeredBy.id)!.total)}.`,
		)
	if (game.minToBoard > 0 && mine && !mine.onBoard) {
		hints.push(`Needs ${fmt(game.minToBoard)} to get on the board.`)
	}
	if (game.farklePenalty > 0 && mine && mine.streak === FARKLES_FOR_PENALTY - 1) {
		hints.push(`${mine.streak} Farkles in a row. One more costs ${fmt(game.farklePenalty)}!`)
	}

	return (
		<form
			onSubmit={handleSubmit}
			className="pop space-y-4 rounded-3xl p-4 sm:p-5"
			style={{ background: playerColor(player.colorIndex) }}
			aria-label="Score a turn"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
				<h2 className="text-3xl">{player.name}’s turn</h2>
				<span className="font-extrabold tabular-nums">On {fmt(mine?.total ?? 0)}</span>
			</div>

			{canRoll.length > 1 && (
				<div
					className="flex flex-wrap items-center gap-1.5"
					role="group"
					aria-label="Who's rolling"
				>
					<span className="mr-1 text-sm font-extrabold">Rolling:</span>
					{canRoll.map((p) => (
						<Button
							key={p.id}
							type="button"
							size="xs"
							variant={p.id === player.id ? 'default' : 'outline'}
							aria-pressed={p.id === player.id}
							onClick={() => {
								setPickedId(p.id)
								setError('')
							}}
						>
							{p.name}
						</Button>
					))}
				</div>
			)}

			{hints.length > 0 && (
				<ul className="space-y-0.5 text-sm font-extrabold">
					{hints.map((hint) => (
						<li key={hint}>{hint}</li>
					))}
				</ul>
			)}

			<div className="space-y-2">
				<label htmlFor="farkle-points" className="sr-only">
					Points banked
				</label>
				<Input
					id="farkle-points"
					name="points"
					type="number"
					inputMode="numeric"
					min={0}
					step={50}
					autoComplete="off"
					placeholder="Points banked"
					className="h-14 text-2xl"
					value={value}
					onChange={handleChange}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? 'farkle-points-error' : undefined}
				/>
				<div className="flex flex-wrap gap-2">
					{QUICK_ADDS.map((n) => (
						<Button
							key={n}
							type="button"
							size="sm"
							variant="outline"
							onClick={() => add(n)}
						>
							+{fmt(n)}
						</Button>
					))}
					{value !== '' && (
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => {
								setValue('')
								setError('')
							}}
						>
							Clear
						</Button>
					)}
				</div>
				{error && (
					<p
						id="farkle-points-error"
						role="alert"
						className="rounded-lg bg-white/80 px-2 py-1 text-sm font-extrabold text-destructive"
					>
						{error}
					</p>
				)}
			</div>

			<div className="grid grid-cols-2 gap-3">
				<Button type="submit" size="lg">
					Bank{Number.isInteger(points) && points > 0 ? ` ${fmt(points)}` : ''}
				</Button>
				<Button type="button" size="lg" variant="destructive" onClick={() => log(0)}>
					Farkle!
				</Button>
			</div>
		</form>
	)
}

export default TurnPanel
