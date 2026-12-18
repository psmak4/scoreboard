import { CheckIcon, UserPlusIcon, UsersIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import PlayerAvatar from '@/components/players/player-avatar'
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
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { checkNewPlayerName, type Seat } from '@/lib/game-store'
import { playerColor } from '@/lib/player-colors'
import { cn } from '@/lib/utils'
import {
	activeProfiles,
	addProfile,
	findProfileByName,
	groupMembers,
	sortGroups,
	suggestColor,
	useRosterStore,
	type Profile,
} from '@/stores/roster-store'

type Params = {
	/** Seats one player; throws an Error whose message is shown if they can't join. */
	onAdd: (seat: Seat) => void
	/** Who's already at the table, so they can't be picked twice. */
	seated: readonly { name: string; profileId?: string }[]
	/** The most players this game can seat, if it has a limit. */
	maxPlayers?: number
	className?: string
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const seatFor = (p: Profile): Seat => ({ name: p.name, colorIndex: p.colorIndex, profileId: p.id })

/**
 * Seats players at a game: tap saved players (or a whole group), type someone
 * new and save them for next time, or add a one-off guest.
 */
const AddPlayerDialog = ({ onAdd, seated, maxPlayers, className }: Params) => {
	const roster = useRosterStore((s) => s.players)
	const allGroups = useRosterStore((s) => s.groups)
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [picked, setPicked] = useState<string[]>([])
	const [name, setName] = useState<string>('')
	const [saveNew, setSaveNew] = useState<boolean>(true)
	const [error, setError] = useState<string>('')

	const seatedIds = new Set(seated.map((p) => p.profileId).filter(Boolean))
	const seatedNames = new Set(seated.map((p) => p.name.trim().toLowerCase()))
	const isSeated = (p: Profile) => seatedIds.has(p.id) || seatedNames.has(p.name.toLowerCase())
	const profiles = activeProfiles(roster)
	const available = profiles.filter((p) => !isSeated(p))
	const groups = sortGroups(allGroups)
		.map((g) => ({ group: g, members: groupMembers(g, roster).filter((p) => !isSeated(p)) }))
		.filter((g) => g.members.length > 0)

	const seatsLeft = maxPlayers === undefined ? undefined : maxPlayers - seated.length
	const count = picked.length + (name.trim() ? 1 : 0)

	const reset = () => {
		setPicked([])
		setName('')
		setSaveNew(true)
		setError('')
	}

	const toggle = (id: string) => {
		setPicked((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))
		setError('')
	}

	const pickGroup = (members: Profile[]) => {
		setPicked((prev) => [
			...prev,
			...members.map((m) => m.id).filter((id) => !prev.includes(id)),
		])
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		if (count === 0) {
			setError(profiles.length > 0 ? 'Tap a player or enter a name' : 'Enter a name')
			return
		}
		if (seatsLeft !== undefined && count > seatsLeft) {
			setError(
				seatsLeft <= 0
					? 'This game is full.'
					: `Only ${plural(seatsLeft, 'more player')} can join. Untick ${plural(count - seatsLeft, 'player')}.`,
			)
			return
		}

		const seats: Seat[] = picked
			.map((id) => roster.get(id))
			.filter((p): p is Profile => !!p)
			.map(seatFor)

		try {
			const typed = name.trim()
			if (typed) {
				// Typing a saved player's name seats that player.
				const existing = findProfileByName(typed)
				if (existing && !picked.includes(existing.id)) {
					seats.push(seatFor(existing))
				} else if (!existing) {
					checkNewPlayerName(typed, [...seated, ...seats])
					seats.push(
						saveNew
							? seatFor(addProfile({ name: typed, colorIndex: suggestColor() }))
							: { name: typed },
					)
				}
			}

			const added: string[] = []
			try {
				for (const seat of seats) {
					onAdd(seat)
					if (seat.profileId) added.push(seat.profileId)
				}
			} finally {
				// If someone couldn't join, keep the rest picked so you can see who's left.
				setPicked((prev) => prev.filter((id) => !added.includes(id)))
			}
			reset()
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (!open) reset()
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" className={className} onClick={() => setIsOpen(true)}>
						<UserPlusIcon />
						Add players
					</Button>
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Who's playing?</DialogTitle>
						<DialogDescription>
							{profiles.length > 0
								? 'Tap your regulars, or add someone new.'
								: "Add who's at the table. Saved players are one tap next time."}
							{seatsLeft !== undefined && seatsLeft > 0 && (
								<> {plural(seatsLeft, 'seat')} left.</>
							)}
						</DialogDescription>
					</DialogHeader>

					{groups.length > 0 && (
						<div className="grid gap-2">
							<p className="text-sm font-extrabold">Groups</p>
							<div className="flex flex-wrap gap-2">
								{groups.map(({ group, members }) => (
									<Button
										key={group.id}
										type="button"
										variant="secondary"
										size="sm"
										onClick={() => pickGroup(members)}
									>
										<UsersIcon />
										{group.name}
									</Button>
								))}
							</div>
						</div>
					)}

					{profiles.length > 0 && (
						<div className="grid gap-2">
							<p className="text-sm font-extrabold">Your players</p>
							{available.length === 0 ? (
								<p className="text-sm font-bold text-muted-foreground">
									Everyone you've saved is already playing.
								</p>
							) : (
								<ul className="grid grid-cols-2 gap-2">
									{available.map((p) => {
										const isPicked = picked.includes(p.id)
										return (
											<li key={p.id}>
												<button
													type="button"
													aria-pressed={isPicked}
													onClick={() => toggle(p.id)}
													className={cn(
														'flex w-full cursor-pointer items-center gap-2 rounded-xl border-3 border-ink p-1.5 pr-2 text-left font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
														isPicked
															? 'shadow-[3px_3px_0_var(--ink)]'
															: 'border-foreground/30 bg-card',
													)}
													style={
														isPicked
															? {
																	background: playerColor(
																		p.colorIndex,
																	),
																}
															: undefined
													}
												>
													<PlayerAvatar
														name={p.name}
														colorIndex={p.colorIndex}
														emoji={p.emoji}
														className="size-8 border-2 text-base"
													/>
													<span className="min-w-0 flex-1 truncate">
														{p.name}
													</span>
													{isPicked && (
														<CheckIcon
															className="size-5 shrink-0"
															strokeWidth={3}
															aria-hidden="true"
														/>
													)}
												</button>
											</li>
										)
									})}
								</ul>
							)}
						</div>
					)}

					<div className="grid gap-2">
						<Label htmlFor="new-player-name">
							{profiles.length > 0 ? 'Someone new' : 'Name'}
						</Label>
						<Input
							id="new-player-name"
							name="name"
							autoComplete="off"
							placeholder={profiles.length > 0 ? 'Their name' : undefined}
							value={name}
							onChange={(e) => {
								setName(e.target.value)
								setError('')
							}}
						/>
						<label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
							<input
								type="checkbox"
								checked={saveNew}
								onChange={(e) => setSaveNew(e.target.checked)}
								className="size-5 accent-ink"
							/>
							Save to Players for next time
						</label>
						{!saveNew && (
							<p className="text-sm font-bold text-muted-foreground">
								They'll join as a one-off guest.
							</p>
						)}
					</div>

					<FieldError>{error}</FieldError>

					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">
							{count > 1 ? `Add ${count} players` : 'Add to game'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default AddPlayerDialog
