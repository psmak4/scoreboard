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
import { playerColor } from '@/lib/player-colors'
import { cn } from '@/lib/utils'
import { activeProfiles, useRosterStore } from '@/stores/roster-store'
import {
	FORMATS,
	updateSetup,
	type CanastaFormat,
	type CanastaGame,
	type SetupForm,
} from '@/stores/canasta-store'
import { UsersIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type SideForm = SetupForm['sides'][number]

type Params = {
	game: CanastaGame
	/** Show the big "Set the table" button instead of the small one. */
	prominent?: boolean
}

/** The colors new seats get, matching the store's defaults. */
const SEAT_COLORS = [0, 3, 2]

/**
 * Picks how the table plays (partners, two or three players) and names
 * everyone. Names can change any time; the format only before the first hand.
 */
const SetupDialog = ({ game, prominent = false }: Params) => {
	const roster = useRosterStore((s) => s.players)
	const savedNames = activeProfiles(roster).map((p) => p.name)
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [format, setFormat] = useState<CanastaFormat>(game.format)
	const [sides, setSides] = useState<SideForm[]>([])
	const [error, setError] = useState<string>('')
	const locked = game.hands.length > 0
	const isTeams = format === 'partners'

	const formFor = (next: CanastaFormat): SideForm[] => {
		const count = FORMATS.find((f) => f.format === next)!.sides
		return Array.from({ length: count }, (_, i) => {
			const side = game.sides[i]
			if (next === game.format && side) {
				return { name: side.name, partners: side.partners ?? ['', ''] }
			}
			return next === 'partners'
				? { name: `Team ${i + 1}`, partners: ['', ''] }
				: { name: '', partners: ['', ''] }
		})
	}

	const update = (i: number, change: Partial<SideForm>) => {
		setSides((prev) => prev.map((f, j) => (j === i ? { ...f, ...change } : f)))
		setError('')
	}

	const handleFormat = (next: CanastaFormat) => {
		setFormat(next)
		setSides(formFor(next))
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			updateSetup({ format, sides }, game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setFormat(game.format)
			setSides(formFor(game.format))
			setError('')
		}
		setIsOpen(open)
	}

	const colorAt = (i: number) => game.sides[i]?.colorIndex ?? SEAT_COLORS[i]

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					prominent ? (
						<Button size="lg" variant="secondary">
							<UsersIcon />
							Set the table
						</Button>
					) : (
						<Button variant="outline" size="sm">
							<UsersIcon />
							{game.format === 'partners' ? 'Teams' : 'Players'}
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Who’s playing</DialogTitle>
						<DialogDescription>
							{locked
								? 'The table is set once a hand is scored, but you can still fix names.'
								: 'Four play as two teams, partners sitting across. Two or three play alone.'}
							{savedNames.length > 0 &&
								' A saved player’s name links their wins to them.'}
						</DialogDescription>
					</DialogHeader>

					<div
						role="radiogroup"
						aria-label="How you're playing"
						className="flex flex-wrap gap-2"
					>
						{FORMATS.map((f) => (
							<button
								key={f.format}
								type="button"
								role="radio"
								aria-checked={format === f.format}
								disabled={locked && f.format !== game.format}
								onClick={() => handleFormat(f.format)}
								className={cn(
									'cursor-pointer rounded-xl border-2 border-ink px-3 py-1.5 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-40',
									format === f.format
										? 'bg-primary text-primary-foreground'
										: 'bg-card',
								)}
							>
								{f.label}
							</button>
						))}
					</div>

					{sides.map((side, i) => (
						<fieldset
							key={`${format}-${i}`}
							className="grid gap-3 rounded-2xl border-3 border-ink p-3"
							style={{
								background: `color-mix(in oklab, ${playerColor(colorAt(i))} 22%, var(--card))`,
							}}
						>
							<legend className="sr-only">
								{isTeams ? `Team ${i + 1}` : `Player ${i + 1}`}
							</legend>
							<div className="grid gap-1.5">
								<Label htmlFor={`side-${i}-name`}>
									{isTeams ? `Team ${i + 1} name` : `Player ${i + 1}`}
								</Label>
								<Input
									id={`side-${i}-name`}
									autoComplete="off"
									autoFocus={i === 0}
									list={
										!isTeams && savedNames.length > 0
											? 'canasta-saved-names'
											: undefined
									}
									value={side.name}
									onChange={(e) => update(i, { name: e.target.value })}
								/>
							</div>
							{isTeams && (
								<div className="grid grid-cols-2 gap-3">
									{side.partners.map((partner, s) => (
										<div key={s} className="grid gap-1.5">
											<Label htmlFor={`side-${i}-partner-${s}`}>
												Partner {s + 1}
											</Label>
											<Input
												id={`side-${i}-partner-${s}`}
												autoComplete="off"
												placeholder="Optional"
												list={
													savedNames.length > 0
														? 'canasta-saved-names'
														: undefined
												}
												value={partner}
												onChange={(e) =>
													update(i, {
														partners: side.partners.map((p, j) =>
															j === s ? e.target.value : p,
														) as [string, string],
													})
												}
											/>
										</div>
									))}
								</div>
							)}
						</fieldset>
					))}
					<datalist id="canasta-saved-names">
						{savedNames.map((name) => (
							<option key={name} value={name} />
						))}
					</datalist>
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

export default SetupDialog
