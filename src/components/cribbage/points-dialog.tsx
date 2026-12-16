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
import { Field, FieldError, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
	MAX_PEG_POINTS,
	MIN_PEG_POINTS,
	addPeg,
	type CribbagePlayer,
} from '@/stores/cribbage-store'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	gameId: string
	player: CribbagePlayer
}

/** Common hand and crib counts, a tap away. */
const PRESETS = [7, 8, 9, 10, 12, 14, 16, 20, 24]

/** Adds any number of points at once, for counting a hand or crib. */
const PointsDialog = ({ gameId, player }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [error, setError] = useState<string>('')

	const save = (points: number) => {
		try {
			addPeg(player.id, points, gameId)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		save(parseNumberInput(value))
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue('')
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button
						variant="outline"
						size="sm"
						className="px-2"
						aria-label={`Add more points for ${player.name}`}
					>
						+#
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Points for {player.name}</DialogTitle>
						<DialogDescription>
							Counting a hand or the crib? Peg it all at once.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<div className="flex flex-wrap gap-2">
							{PRESETS.map((preset) => (
								<Button
									key={preset}
									type="button"
									size="sm"
									variant="outline"
									className="w-12"
									onClick={() => save(preset)}
								>
									+{preset}
								</Button>
							))}
						</div>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="points">Or type it</Label>
							<Input
								id="points"
								name="points"
								type="number"
								inputMode="numeric"
								min={MIN_PEG_POINTS}
								max={MAX_PEG_POINTS}
								step={1}
								autoComplete="off"
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'points-error' : undefined}
							/>
							<FieldError id="points-error">{error}</FieldError>
						</Field>
					</FieldGroup>
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Peg it</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default PointsDialog
