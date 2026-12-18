import { ArchiveRestoreIcon, Trash2Icon } from 'lucide-react'
import GroupFormDialog from '@/components/players/group-form-dialog'
import PlayerAvatar from '@/components/players/player-avatar'
import PlayerFormDialog from '@/components/players/player-form-dialog'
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
import { playerColor } from '@/lib/player-colors'
import {
	activeProfiles,
	deleteProfile,
	groupMembers,
	setArchived,
	sortGroups,
	sortProfiles,
	useRosterStore,
	type Profile,
} from '@/stores/roster-store'

/** The little crowd of avatars in the empty state. */
const EMPTY_CROWD = [
	{ name: 'A', colorIndex: 0, emoji: '🦊' },
	{ name: 'B', colorIndex: 3, emoji: '🐸' },
	{ name: 'C', colorIndex: 1, emoji: '🦄' },
	{ name: 'D', colorIndex: 4, emoji: '🐙' },
]

const DeleteProfileDialog = ({ profile }: { profile: Profile }) => (
	<Dialog>
		<DialogTrigger
			render={
				<Button variant="outline" size="icon-sm" aria-label={`Delete ${profile.name}`}>
					<Trash2Icon />
				</Button>
			}
		/>
		<DialogContent className="sm:max-w-sm">
			<DialogHeader>
				<DialogTitle>Delete {profile.name}?</DialogTitle>
				<DialogDescription>
					They'll leave your players and groups for good. Games they played keep their
					name, but their wins won't be linked to a saved player anymore.
				</DialogDescription>
			</DialogHeader>
			<DialogFooter>
				<DialogClose render={<Button variant="outline">Keep</Button>} />
				<DialogClose
					render={
						<Button variant="destructive" onClick={() => deleteProfile(profile.id)}>
							Delete
						</Button>
					}
				/>
			</DialogFooter>
		</DialogContent>
	</Dialog>
)

const PlayersPage = () => {
	const players = useRosterStore((s) => s.players)
	const allGroups = useRosterStore((s) => s.groups)
	const active = activeProfiles(players)
	const archived = sortProfiles(players.values()).filter((p) => p.archived)
	const groups = sortGroups(allGroups)

	return (
		<section className="space-y-6">
			<div>
				<h1 className="text-4xl sm:text-5xl">Players</h1>
				<p className="mt-1 text-lg font-bold text-muted-foreground">
					Save your regulars once, then tap them in at any game.
				</p>
			</div>

			<section
				className="pop space-y-4 rounded-3xl bg-card p-5"
				aria-labelledby="players-heading"
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 id="players-heading" className="text-3xl">
						Your players
					</h2>
					{active.length > 0 && <PlayerFormDialog />}
				</div>

				{active.length === 0 ? (
					<div className="flex flex-col items-center gap-3 rounded-2xl border-3 border-dashed border-foreground/40 px-6 py-8 text-center">
						<div className="animate-wiggle flex -space-x-3">
							{EMPTY_CROWD.map((p) => (
								<PlayerAvatar key={p.name} {...p} className="size-14 text-3xl" />
							))}
						</div>
						<h3 className="text-2xl">Nobody's saved yet</h3>
						<p className="max-w-xs font-bold text-muted-foreground">
							Add the people you play with. Their wins follow them across every game.
						</p>
						<PlayerFormDialog />
					</div>
				) : (
					<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{active.map((p) => (
							<li
								key={p.id}
								className="flex items-center gap-3 rounded-2xl border-3 border-ink p-2.5"
								style={{
									background: `color-mix(in oklab, ${playerColor(p.colorIndex)} 25%, var(--card))`,
								}}
							>
								<PlayerAvatar
									name={p.name}
									colorIndex={p.colorIndex}
									emoji={p.emoji}
								/>
								<span className="min-w-0 flex-1 truncate text-lg font-black">
									{p.name}
								</span>
								<PlayerFormDialog profile={p} />
							</li>
						))}
					</ul>
				)}
			</section>

			<section
				className="pop space-y-4 rounded-3xl bg-sun p-5"
				aria-labelledby="groups-heading"
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<h2 id="groups-heading" className="text-3xl">
							Groups
						</h2>
						<p className="text-sm font-bold">
							Start any game with a group, then untick whoever's missing.
						</p>
					</div>
					<GroupFormDialog disabled={active.length < 2} />
				</div>

				{groups.length === 0 ? (
					<p className="rounded-2xl border-3 border-dashed border-foreground/40 p-4 font-bold">
						{active.length < 2
							? 'Save at least two players, then make a group like “Family” or “Friday night”.'
							: 'No groups yet. Make one for the crew you play with most.'}
					</p>
				) : (
					<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{groups.map((g) => {
							const members = groupMembers(g, players)
							return (
								<li
									key={g.id}
									className="flex items-center gap-3 rounded-2xl border-3 border-ink bg-card p-3"
								>
									<div className="min-w-0 flex-1 space-y-1.5">
										<p className="font-heading text-2xl leading-none tracking-wide">
											{g.name}
										</p>
										<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
											<span className="flex -space-x-2">
												{members.slice(0, 6).map((p) => (
													<PlayerAvatar
														key={p.id}
														name={p.name}
														colorIndex={p.colorIndex}
														emoji={p.emoji}
														className="size-8 border-2 text-base"
													/>
												))}
											</span>
											<span className="min-w-0 text-sm font-bold break-words text-muted-foreground">
												{members.length === 0
													? 'Nobody left'
													: members.map((p) => p.name).join(', ')}
											</span>
										</div>
									</div>
									<GroupFormDialog group={g} />
								</li>
							)
						})}
					</ul>
				)}
			</section>

			{archived.length > 0 && (
				<section className="space-y-3" aria-labelledby="archived-heading">
					<div>
						<h2 id="archived-heading" className="text-2xl">
							Archived
						</h2>
						<p className="text-sm font-bold text-muted-foreground">
							Hidden from pickers and groups. Their old games are untouched.
						</p>
					</div>
					<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
						{archived.map((p) => (
							<li
								key={p.id}
								className="flex items-center gap-3 rounded-2xl border-3 border-dashed border-foreground/40 p-2.5"
							>
								<PlayerAvatar
									name={p.name}
									colorIndex={p.colorIndex}
									emoji={p.emoji}
									className="opacity-60"
								/>
								<span className="min-w-0 flex-1 truncate font-extrabold text-muted-foreground">
									{p.name}
								</span>
								<Button
									variant="outline"
									size="sm"
									onClick={() => setArchived(p.id, false)}
								>
									<ArchiveRestoreIcon />
									Restore
								</Button>
								<DeleteProfileDialog profile={p} />
							</li>
						))}
					</ul>
				</section>
			)}
		</section>
	)
}

export default PlayersPage
