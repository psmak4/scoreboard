import { TriangleAlertIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { reloadToLatest } from '@/lib/apply-update'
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
	const newer = useSaveStatus((s) => s.newer.size > 0)
	if (newer) return <NewerVersionWarning />
	if (!failed) return null

	return (
		<div className="sticky top-0 z-40 px-4 pt-3 sm:px-6 print:hidden">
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

/**
 * Shown when this copy of the app is older than the one that last saved
 * (Scoreboard updated in another tab, or an installed app left open). The
 * newer save is left untouched, so nothing here can be saved until a reload.
 */
const NewerVersionWarning = () => (
	<div className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
		<div
			role="alert"
			className="pop mx-auto flex max-w-4xl flex-col gap-3 rounded-2xl bg-sun px-4 py-3 text-ink sm:flex-row sm:items-center"
		>
			<div className="flex min-w-0 flex-1 items-start gap-3">
				<TriangleAlertIcon
					className="mt-0.5 size-6 shrink-0"
					strokeWidth={2.5}
					aria-hidden="true"
				/>
				<div className="min-w-0">
					<p className="font-heading text-xl leading-tight tracking-wide">
						Scoreboard has been updated
					</p>
					<p className="text-sm font-bold">
						A newer version saved your games. Reload to see them; changes made here
						until then won't be saved.
					</p>
				</div>
			</div>
			<Button size="sm" onClick={reloadToLatest}>
				Reload
			</Button>
		</div>
	</div>
)

export default SaveWarning
