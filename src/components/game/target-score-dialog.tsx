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
import { parseNumberInput } from '@/lib/utils'
import { PencilIcon } from 'lucide-react'
import { useState, type ChangeEvent, type SubmitEvent } from 'react'

type Params = {
	/** The game's current target. */
	targetScore: number
	min: number
	max: number
	/** What the target must be a multiple of. */
	step?: number
	/** Quick picks shown under the field. */
	presets: readonly number[]
	/** How the game ends, shown under the title. */
	description: string
	/** Saves the new target; throws a message to show if it isn't allowed. */
	onSave: (targetScore: number) => void
}

const format = (n: number) => n.toLocaleString('en-US')

/** The "Target 100" button on a game's page and the dialog that changes it. */
const TargetScoreDialog = ({
	targetScore,
	min,
	max,
	step = 1,
	presets,
	description,
	onSave,
}: Params) => {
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
			onSave(parseNumberInput(value))
			setIsOpen(false)
		} catch (error) {
			if (error instanceof Error) setError(error.message)
		}
	}

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setValue(String(targetScore))
			setError('')
		}
		setIsOpen(open)
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button variant="outline" size="sm" aria-label="Change target score">
						<PencilIcon />
						Target {format(targetScore)}
					</Button>
				}
			/>
			<DialogContent className="sm:max-w-sm">
				<form onSubmit={handleFormSubmit} className="grid gap-5">
					<DialogHeader>
						<DialogTitle>Target score</DialogTitle>
						<DialogDescription>{description}</DialogDescription>
					</DialogHeader>
					<FieldGroup>
						<Field data-invalid={error ? true : undefined}>
							<Label htmlFor="target">Play to</Label>
							<Input
								id="target"
								name="target"
								type="number"
								inputMode="numeric"
								min={min}
								max={max}
								step={step}
								autoComplete="off"
								autoFocus
								value={value}
								onChange={handleChange}
								aria-invalid={error ? true : undefined}
								aria-describedby={error ? 'target-error' : undefined}
							/>
							<FieldError id="target-error">{error}</FieldError>
						</Field>
						<div className="flex flex-wrap gap-2">
							{presets.map((preset) => (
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
									{format(preset)}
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

export default TargetScoreDialog
