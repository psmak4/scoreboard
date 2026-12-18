import { useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'
import { applyUpdate, setUpdateRegistration } from '@/lib/apply-update'

// An installed app can stay open for days, so look for a new deploy every hour
// as well as on each launch.
const UPDATE_CHECK_MS = 60 * 60 * 1000

/**
 * Registers the service worker that makes Scoreboard work offline, and shows a
 * bar when a new version has downloaded. The new version only takes over when
 * the player taps Reload; saved games live in localStorage, so reloading never
 * loses a score.
 */
const UpdatePrompt = () => {
	const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined)
	const [reloading, setReloading] = useState(false)
	const {
		needRefresh: [needRefresh, setNeedRefresh],
	} = useRegisterSW({
		onRegisteredSW(_url, registration) {
			if (!registration) return
			registrationRef.current = registration
			setUpdateRegistration(registration)
			setInterval(() => {
				if (navigator.onLine) void registration.update()
			}, UPDATE_CHECK_MS)
		},
	})

	if (!needRefresh) return null

	return (
		<div
			role="status"
			className="fixed inset-x-0 bottom-0 z-50 flex print:hidden justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
		>
			<div className="pop flex w-full max-w-md items-center gap-3 rounded-2xl bg-card px-4 py-3 text-foreground">
				<p className="flex-1 font-bold">A new version of Scoreboard is ready.</p>
				<Button size="sm" variant="outline" onClick={() => setNeedRefresh(false)}>
					Later
				</Button>
				<Button
					size="sm"
					disabled={reloading}
					onClick={() => {
						setReloading(true)
						applyUpdate(registrationRef.current)
					}}
				>
					{reloading ? 'Reloading…' : 'Reload'}
				</Button>
			</div>
		</div>
	)
}

export default UpdatePrompt
