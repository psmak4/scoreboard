import { MonitorSmartphoneIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { isWakeLockSupported, useWakeLock } from '@/lib/wake-lock'
import { setKeepScreenOn, useSettingsStore } from '@/stores/settings-store'

/**
 * Keeps the screen on while a game is open (unless turned off), with a small
 * switch to change that. The choice is remembered for every game. Browsers
 * that can't keep the screen on get no switch, and the screen sleeps as usual.
 */
const KeepAwakeToggle = () => {
	const keepScreenOn = useSettingsStore((s) => s.keepScreenOn)
	const supported = isWakeLockSupported()
	useWakeLock(supported && keepScreenOn)

	if (!supported) return null

	return (
		<button
			type="button"
			role="switch"
			aria-checked={keepScreenOn}
			onClick={() => setKeepScreenOn(!keepScreenOn)}
			className={cn(
				'inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-1 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
				keepScreenOn ? 'bg-sun text-ink' : 'bg-card text-muted-foreground',
			)}
		>
			<MonitorSmartphoneIcon className="size-4" strokeWidth={2.5} aria-hidden="true" />
			Screen on
			<span
				aria-hidden="true"
				className={cn(
					'relative ml-0.5 h-4 w-7 rounded-full border-2 border-ink',
					keepScreenOn ? 'bg-ink' : 'bg-background',
				)}
			>
				<span
					className={cn(
						'absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full',
						keepScreenOn ? 'right-0.5 bg-sun' : 'left-0.5 bg-foreground',
					)}
				/>
			</span>
		</button>
	)
}

export default KeepAwakeToggle
