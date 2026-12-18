import { ArchiveIcon, PencilIcon, UserPlusIcon } from 'lucide-react'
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
import { PLAYER_COLOR_COUNT, playerColor } from '@/lib/player-colors'
import { cn } from '@/lib/utils'
import {
	AVATAR_EMOJI,
	addProfile,
	setArchived,
	suggestColor,
	updateProfile,
	type Profile,
} from '@/stores/roster-store'

const COLOR_NAMES = ['Tomato', 'Sun', 'Mint', 'Sky', 'Grape', 'Tangerine', 'Bubblegum']

const swatch =
	'grid cursor-pointer place-items-center rounded-full border-3 outline-none focus-visible:ring-4 focus-visible:ring-ring/60'

/** Adds a saved player, or edits one (name, color, emoji) when given `profile`. */
const PlayerFormDialog = ({ profile }: { profile?: Profile }) => {
	const [isOpen, setIsOpen] = useState(false)
	const [name, setName] = useState('')
	const [colorIndex, setColorIndex] = useState(0)
	const [emoji, setEmoji] = useState<string | undefined>(undefined)
	const [error, setError] = useState('')

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setName(profile?.name ?? '')
			setColorIndex(profile?.colorIndex ?? suggestColor())
			setEmoji(profile?.emoji)
			setError('')
		}
		setIsOpen(open)
	}

	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		try {
			if (profile) updateProfile(profile.id, { name, colorIndex, emoji })
			else addProfile({ name, colorIndex, emoji })
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					profile ? (
						<Button
							variant="outline"
							size="icon-sm"
							aria-label={`Edit ${profile.name}`}
						>
							<PencilIcon />
						</Button>
					) : (
						<Button>
							<UserPlusIcon />
							Add player
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>{profile ? 'Edit player' : 'New player'}</DialogTitle>
						<DialogDescription>
							{profile
								? 'Games already played keep the name they were played under.'
								: 'Save them once, then tap them in at any game.'}
						</DialogDescription>
					</DialogHeader>

					<div className="flex items-center gap-3">
						<PlayerAvatar
							name={name || '?'}
							colorIndex={colorIndex}
							emoji={emoji}
							className="size-14 text-3xl"
						/>
						<div className="grid flex-1 gap-1.5">
							<Label htmlFor="player-name">Name</Label>
							<Input
								id="player-name"
								autoComplete="off"
								maxLength={30}
								value={name}
								onChange={(e) => {
									setName(e.target.value)
									setError('')
								}}
								aria-invalid={error ? true : undefined}
							/>
						</div>
					</div>

					<fieldset className="grid gap-2">
						<legend className="mb-2 text-sm font-extrabold">Color</legend>
						<div className="flex flex-wrap gap-2">
							{Array.from({ length: PLAYER_COLOR_COUNT }, (_, i) => (
								<button
									key={i}
									type="button"
									aria-label={COLOR_NAMES[i]}
									aria-pressed={colorIndex === i}
									onClick={() => setColorIndex(i)}
									className={cn(
										swatch,
										'size-10',
										colorIndex === i
											? 'border-ink shadow-[3px_3px_0_var(--ink)]'
											: 'border-foreground/30',
									)}
									style={{ background: playerColor(i) }}
								>
									{colorIndex === i && (
										<span className="size-3 rounded-full bg-ink" />
									)}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset className="grid gap-2">
						<legend className="mb-2 text-sm font-extrabold">
							Emoji <span className="text-muted-foreground">(optional)</span>
						</legend>
						<div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
							<button
								type="button"
								aria-pressed={!emoji}
								onClick={() => setEmoji(undefined)}
								className={cn(
									'h-10 cursor-pointer rounded-xl border-2 text-xs font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
									!emoji ? 'border-ink bg-sun' : 'border-foreground/20 bg-card',
								)}
							>
								None
							</button>
							{AVATAR_EMOJI.map((e) => (
								<button
									key={e}
									type="button"
									aria-pressed={emoji === e}
									onClick={() => setEmoji(e)}
									className={cn(
										'h-10 cursor-pointer rounded-xl border-2 text-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
										emoji === e
											? 'border-ink bg-sun'
											: 'border-foreground/20 bg-card',
									)}
								>
									{e}
								</button>
							))}
						</div>
					</fieldset>

					<FieldError>{error}</FieldError>

					<DialogFooter>
						{profile && (
							<Button
								type="button"
								variant="ghost"
								className="sm:mr-auto"
								onClick={() => {
									setArchived(profile.id, true)
									setIsOpen(false)
								}}
							>
								<ArchiveIcon />
								Archive
							</Button>
						)}
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">{profile ? 'Save' : 'Add player'}</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default PlayerFormDialog
