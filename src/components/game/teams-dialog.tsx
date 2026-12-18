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
import { activeProfiles, useRosterStore } from '@/stores/roster-store'
import type { Team, TeamNames } from '@/lib/teams'
import { UsersIcon } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

type TeamForm = TeamNames

type Params = {
	teams: readonly Team[]
	/** Saves the new names; throws a message to show if they don't work. */
	onSave: (teams: TeamNames[]) => void
	/** Show the big "Name the teams" button instead of the small one. */
	prominent?: boolean
}

/** Renames the two teams and their partners (Spades, Euchre). Names never change the score, so this works any time. */
const TeamsDialog = ({ teams: saved, onSave, prominent = false }: Params) => {
	const roster = useRosterStore((s) => s.players)
	const savedNames = activeProfiles(roster).map((p) => p.name)
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [teams, setTeams] = useState<TeamForm[]>([])
	const [error, setError] = useState<string>('')

	const update = (t: number, change: Partial<TeamForm>) => {
		setTeams((prev) => prev.map((f, i) => (i === t ? { ...f, ...change } : f)))
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			onSave(teams)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setTeams(saved.map((t) => ({ name: t.name, players: [...t.players] })))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					prominent ? (
						<Button size="lg" variant="secondary">
							<UsersIcon />
							Name the teams
						</Button>
					) : (
						<Button variant="outline" size="sm">
							<UsersIcon />
							Teams
						</Button>
					)
				}
			/>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Teams</DialogTitle>
						<DialogDescription>
							Partners sit across from each other. Player names are optional
							{savedNames.length > 0
								? '; a saved player’s name links their wins to them.'
								: '.'}
						</DialogDescription>
					</DialogHeader>
					{teams.map((team, t) => (
						<fieldset
							key={saved[t].id}
							className="grid gap-3 rounded-2xl border-3 border-ink p-3"
							style={{
								background: `color-mix(in oklab, ${playerColor(saved[t].colorIndex)} 22%, var(--card))`,
							}}
						>
							<legend className="sr-only">Team {t + 1}</legend>
							<div className="grid gap-1.5">
								<Label htmlFor={`team-${t}-name`}>Team {t + 1} name</Label>
								<Input
									id={`team-${t}-name`}
									autoComplete="off"
									autoFocus={t === 0}
									value={team.name}
									onChange={(e) => update(t, { name: e.target.value })}
								/>
							</div>
							<div className="grid grid-cols-2 gap-3">
								{team.players.map((player, s) => (
									<div key={s} className="grid gap-1.5">
										<Label htmlFor={`team-${t}-player-${s}`}>
											Partner {s + 1}
										</Label>
										<Input
											id={`team-${t}-player-${s}`}
											autoComplete="off"
											placeholder="Optional"
											list={
												savedNames.length > 0
													? 'saved-player-names'
													: undefined
											}
											value={player}
											onChange={(e) =>
												update(t, {
													players: team.players.map((p, i) =>
														i === s ? e.target.value : p,
													) as [string, string],
												})
											}
										/>
									</div>
								))}
							</div>
						</fieldset>
					))}
					<datalist id="saved-player-names">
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

export default TeamsDialog
