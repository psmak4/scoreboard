import { CheckIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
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
import { playerColor } from '@/lib/player-colors'
import { cn } from '@/lib/utils'
import {
	activeProfiles,
	addGroup,
	deleteGroup,
	updateGroup,
	useRosterStore,
	type Group,
} from '@/stores/roster-store'

type Props = {
	group?: Group
	disabled?: boolean
}

/** Makes a group, or edits one (name and who's in it) when given `group`. */
const GroupFormDialog = ({ group, disabled }: Props) => {
	const roster = useRosterStore((s) => s.players)
	const [isOpen, setIsOpen] = useState(false)
	const [name, setName] = useState('')
	const [picked, setPicked] = useState<string[]>([])
	const [error, setError] = useState('')

	const profiles = activeProfiles(roster)

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setName(group?.name ?? '')
			setPicked(group?.playerIds.filter((id) => roster.get(id)?.archived === false) ?? [])
			setError('')
		}
		setIsOpen(open)
	}

	const toggle = (id: string) => {
		setPicked((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))
		setError('')
	}

	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			// Archived members stay in the group, so they're back if restored.
			const archived = group?.playerIds.filter((id) => roster.get(id)?.archived) ?? []
			const fields = { name, playerIds: [...picked, ...archived] }
			if (group) updateGroup(group.id, fields)
			else addGroup(fields)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					group ? (
						<Button variant="outline" size="icon-sm" aria-label={`Edit ${group.name}`}>
							<PencilIcon />
						</Button>
					) : (
						<Button variant="secondary" disabled={disabled}>
							<PlusIcon />
							New group
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>{group ? 'Edit group' : 'New group'}</DialogTitle>
						<DialogDescription>
							Pick who usually plays. Tap in the order you sit, if it matters (like
							Spades partners).
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-1.5">
						<Label htmlFor="group-name">Group name</Label>
						<Input
							id="group-name"
							autoComplete="off"
							maxLength={30}
							placeholder="Family, Friday night…"
							value={name}
							onChange={(e) => {
								setName(e.target.value)
								setError('')
							}}
						/>
					</div>

					<div className="grid gap-2">
						<p className="text-sm font-extrabold">
							Players{' '}
							<span className="text-muted-foreground">({picked.length} picked)</span>
						</p>
						<ul className="grid grid-cols-2 gap-2">
							{profiles.map((p) => {
								const order = picked.indexOf(p.id) + 1
								return (
									<li key={p.id}>
										<button
											type="button"
											aria-pressed={order > 0}
											onClick={() => toggle(p.id)}
											className={cn(
												'flex w-full cursor-pointer items-center gap-2 rounded-xl border-3 p-1.5 pr-2 text-left font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
												order > 0
													? 'border-ink shadow-[3px_3px_0_var(--ink)]'
													: 'border-foreground/30 bg-card',
											)}
											style={
												order > 0
													? { background: playerColor(p.colorIndex) }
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
											{order > 0 && (
												<span className="flex items-center text-sm">
													{order}
													<CheckIcon
														className="size-4"
														strokeWidth={3}
														aria-hidden="true"
													/>
												</span>
											)}
										</button>
									</li>
								)
							})}
						</ul>
					</div>

					<FieldError>{error}</FieldError>

					<DialogFooter>
						{group && (
							<Button
								type="button"
								variant="ghost"
								className="sm:mr-auto"
								onClick={() => {
									deleteGroup(group.id)
									setIsOpen(false)
								}}
							>
								<Trash2Icon />
								Delete group
							</Button>
						)}
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">{group ? 'Save' : 'Make group'}</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default GroupFormDialog
