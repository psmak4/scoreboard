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
import { MAX_HOLE_COUNT, MIN_HOLE_COUNT, setHoleCount, type GolfGame } from '@/stores/golf-store'
import { PencilIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { parseNumberInput } from '@/lib/utils'

type Params = {
	game: GolfGame
}

const PRESETS = [4, 9, 12, 18]

const HoleCountDialog = ({ game }: Params) => {
	const [isOpen, setIsOpen] = useState<boolean>(false)
	const [value, setValue] = useState<string>('')
	const [error, setError] = useState<string>('')

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value)
		setError('')
	}

	const handleFormSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		try {
			setHoleCount(parseNumberInput(value), game.id)
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(game.holeCount))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change number of holes">
						<PencilIcon />
						{game.holeCount} holes
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Number of holes</DialogTitle>
						<DialogDescription>
							One hole is one hand. After the last hole, the lowest total wins.
						</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="holes">Holes</Label>
							<Input
								id="holes"
								name="holes"
								type="number"
								inputMode="numeric"
								min={MIN_HOLE_COUNT}
								max={MAX_HOLE_COUNT}
								step={1}
								autoComplete="off"
								autoFocus
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'holes-error' : undefined}
							/>
							<FieldError id="holes-error">{error}</FieldError>
						</Field>
						<div className="flex flex-wrap gap-2">
							{PRESETS.map((preset) => (
								<Button
									key={preset}
									type="button"
									size="xs"
									variant={String(preset) === value ? 'default' : 'outline'}
									onClick={() => {
										setValue(String(preset))
										setError('')
									}}
								>
									{preset}
								</Button>
							))}
						</div>
					</FieldGroup>
					<DialogFooter>
						<DialogClose render={<Button variant="outline">Cancel</Button>} />
						<Button type="submit">Save</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export default HoleCountDialog
