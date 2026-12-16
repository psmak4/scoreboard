import { TriangleAlertIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
	dismissSaveWarning,
	isQuotaError,
	retryFailedSaves,
	useSaveStatus,
} from '@/lib/save-status'

/**
 * A bar across the top of every page when a change didn't get saved, most
 * often because the device's storage is full. Scores still show on screen,
 * but would be gone after a reload, so the player needs to know. It stays
 * until a save works again (Try again, or the next change) or it's dismissed.
 */
const SaveWarning = () => {
	const failed = useSaveStatus((s) => s.failed.size > 0)
	const error = useSaveStatus((s) => s.error)
	if (!failed) return null

	return (
		<div className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
			<div
				role="alert"
				className="pop mx-auto flex max-w-4xl flex-col gap-3 rounded-2xl bg-tomato px-4 py-3 text-ink sm:flex-row sm:items-center"
			>
				<div className="flex min-w-0 flex-1 items-start gap-3">
					<TriangleAlertIcon
						className="mt-0.5 size-6 shrink-0"
						strokeWidth={2.5}
						aria-hidden="true"
					/>
					<div className="min-w-0">
						<p className="font-heading text-xl leading-tight tracking-wide">
							Your last change wasn't saved
						</p>
						<p className="text-sm font-bold">
							{isQuotaError(error)
								? "This device's storage is full. Keep this page open, free up some space, then try again."
								: "Your browser wouldn't let Scoreboard save. Keep this page open and try again."}
						</p>
					</div>
				</div>
				<div className="flex gap-2 max-sm:*:flex-1">
					<Button size="sm" variant="outline" onClick={dismissSaveWarning}>
						Dismiss
					</Button>
					<Button size="sm" onClick={retryFailedSaves}>
						Try again
					</Button>
				</div>
			</div>
		</div>
	)
}

export default SaveWarning
