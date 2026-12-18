import { MonitorSmartphoneIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react'
import type { ThemeChoice } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { setTheme, useSettingsStore } from '@/stores/settings-store'

const OPTIONS: { value: ThemeChoice; label: string; Icon: LucideIcon }[] = [
	{ value: 'system', label: 'System', Icon: MonitorSmartphoneIcon },
	{ value: 'light', label: 'Light', Icon: SunIcon },
	{ value: 'dark', label: 'Dark', Icon: MoonIcon },
]

/** Light, dark, or match the device. Lives in the footer; remembered on this device. */
const ThemeToggle = () => {
	const theme = useSettingsStore((s) => s.theme)
	return (
		<div
			role="radiogroup"
			aria-label="Theme"
			className="inline-flex rounded-full border-2 border-ink bg-background p-0.5"
		>
			{OPTIONS.map(({ value, label, Icon }) => {
				const checked = theme === value
				return (
					<button
						key={value}
						type="button"
						role="radio"
						aria-checked={checked}
						onClick={() => setTheme(value)}
						className={cn(
							'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
							checked
								? 'bg-primary text-primary-foreground'
								: 'text-muted-foreground',
						)}
					>
						<Icon className="size-4" strokeWidth={2.5} aria-hidden="true" />
						{label}
					</button>
				)
			})}
		</div>
	)
}

export default ThemeToggle
