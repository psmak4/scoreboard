import { ArrowLeftIcon, CheckIcon, UsersIcon } from 'lucide-react'
import { useState } from 'react'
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
import { plural, seatProblem, type GameSeats } from '@/lib/seats'
import { playerColor } from '@/lib/player-colors'
import { cn } from '@/lib/utils'
import { groupMembers, sortGroups, useRosterStore, type Group } from '@/stores/roster-store'

/** A saved player taking a seat in a new game. */
export type GroupSeat = { id: string; name: string; colorIndex: number; profileId: string }

type Props = {
	gameName: string
	seats?: GameSeats
	onStart: (table: GroupSeat[]) => void
}

/**
 * Starts a game with one of your groups: pick the group, untick whoever
 * isn't here tonight, and go. Checks the game's player count first.
 */
const GroupStartDialog = ({ gameName, seats, onStart }: Props) => {
	const players = useRosterStore((s) => s.players)
	const allGroups = useRosterStore((s) => s.groups)
	const groups = sortGroups(allGroups).filter((g) => groupMembers(g, players).length > 0)
	const [isOpen, setIsOpen] = useState(false)
	const [group, setGroup] = useState<Group | null>(null)
	const [absent, setAbsent] = useState<string[]>([])

	if (groups.length === 0) return null

	const choose = (g: Group | null) => {
		setGroup(g)
		setAbsent([])
	}

	const handleOpenChange = (open: boolean) => {
		// With one group there's nothing to choose, so go straight to who's here.
		if (open) choose(groups.length === 1 ? groups[0] : null)
		setIsOpen(open)
	}

	const members = group ? groupMembers(group, players) : []
	const here = members.filter((m) => !absent.includes(m.id))
	const problem = group ? seatProblem(here.length, gameName, seats) : null

	const start = () => {
		if (problem) return
		setIsOpen(false)
		onStart(
			here.map((p) => ({
				id: p.id,
				name: p.name,
				colorIndex: p.colorIndex,
				profileId: p.id,
			})),
		)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button size="lg" variant="outline">
						<UsersIcon className="size-6" />
						Start with a group
					</Button>
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				{!group ? (
					<div className="grid gap-5">
						<DialogHeader>
							<DialogTitle>Pick a group</DialogTitle>
							<DialogDescription>
								You can untick anyone who isn't here next.
							</DialogDescription>
						</DialogHeader>
						<ul className="grid grid-cols-1 gap-2">
							{groups.map((g) => {
								const people = groupMembers(g, players)
								return (
									<li key={g.id}>
										<button
											type="button"
											onClick={() => choose(g)}
											className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border-3 border-ink bg-card p-3 text-left shadow-[3px_3px_0_var(--ink)] outline-none focus-visible:ring-4 focus-visible:ring-ring/60 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)]"
										>
											<span className="min-w-0 flex-1">
												<span className="block font-heading text-xl tracking-wide">
													{g.name}
												</span>
												<span className="block text-sm font-bold text-muted-foreground">
													{people.map((p) => p.name).join(', ')}
												</span>
											</span>
											<span className="flex -space-x-2">
												{people.slice(0, 4).map((p) => (
													<PlayerAvatar
														key={p.id}
														name={p.name}
														colorIndex={p.colorIndex}
														emoji={p.emoji}
														className="size-8 border-2 text-base"
													/>
												))}
											</span>
										</button>
									</li>
								)
							})}
						</ul>
						<DialogFooter>
							<DialogClose render={<Button variant="outline">Cancel</Button>} />
						</DialogFooter>
					</div>
				) : (
					<div className="grid gap-5">
						<DialogHeader>
							<DialogTitle>{group.name}</DialogTitle>
							<DialogDescription>
								Untick anyone who isn't here tonight.
								{seats?.hint ? ` ${seats.hint}` : ''}
							</DialogDescription>
						</DialogHeader>
						<ul className="grid grid-cols-1 gap-2">
							{members.map((p) => {
								const isHere = !absent.includes(p.id)
								const seat = here.indexOf(p) + 1
								return (
									<li key={p.id}>
										<button
											type="button"
											aria-pressed={isHere}
											onClick={() =>
												setAbsent((prev) =>
													isHere
														? [...prev, p.id]
														: prev.filter((id) => id !== p.id),
												)
											}
											className={cn(
												'flex w-full cursor-pointer items-center gap-3 rounded-2xl border-3 p-2 pr-3 text-left font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
												isHere
													? 'border-ink shadow-[3px_3px_0_var(--ink)]'
													: 'border-foreground/30 bg-card text-muted-foreground',
											)}
											style={
												isHere
													? { background: playerColor(p.colorIndex) }
													: undefined
											}
										>
											<PlayerAvatar
												name={p.name}
												colorIndex={p.colorIndex}
												emoji={p.emoji}
											/>
											<span className="min-w-0 flex-1 truncate text-lg">
												{p.name}
											</span>
											{isHere ? (
												<span className="flex items-center gap-1 text-sm">
													{seats?.hint && <span>Seat {seat}</span>}
													<CheckIcon
														className="size-5"
														strokeWidth={3}
														aria-hidden="true"
													/>
												</span>
											) : (
												<span className="text-sm">Not here</span>
											)}
										</button>
									</li>
								)
							})}
						</ul>
						{problem && (
							<p role="status" className="text-sm font-extrabold text-destructive">
								{problem}
							</p>
						)}
						<DialogFooter>
							{groups.length > 1 ? (
								<Button variant="outline" onClick={() => choose(null)}>
									<ArrowLeftIcon />
									Groups
								</Button>
							) : (
								<DialogClose render={<Button variant="outline">Cancel</Button>} />
							)}
							<Button disabled={!!problem} onClick={start}>
								Start with {plural(here.length, 'player')}
							</Button>
						</DialogFooter>
					</div>
				)}
			</DialogContent>
		</Dialog>
	)
}

export default GroupStartDialog
