import { describe, expect, it } from 'vitest'
import { THEME_COLORS, themeScript } from '@/lib/theme'

const settings = (theme?: string) =>
	JSON.stringify({ state: { keepScreenOn: true, theme }, version: 1 })

/** Runs the head script against a stand-in page, device setting and storage. */
const run = (stored: string | null, deviceDark: boolean, script = themeScript()) => {
	const classes = new Set<string>()
	let color = ''
	const document = {
		documentElement: {
			classList: {
				toggle: (name: string, on: boolean) =>
					on ? classes.add(name) : classes.delete(name),
			},
		},
		querySelector: () => ({ setAttribute: (_: string, value: string) => (color = value) }),
	}
	const matchMedia = () => ({ matches: deviceDark })
	new Function('document', 'window', 'matchMedia', 'localStorage', script)(
		document,
		{ matchMedia },
		matchMedia,
		{ getItem: () => stored },
	)
	return { dark: classes.has('dark'), color }
}

describe('themeScript', () => {
	it('follows the device until a look is picked', () => {
		expect(run(null, true)).toEqual({ dark: true, color: THEME_COLORS.dark })
		expect(run(null, false)).toEqual({ dark: false, color: THEME_COLORS.light })
		expect(run(settings('system'), true).dark).toBe(true)
		// Saves from before dark mode have no theme yet.
		expect(run(settings(), true).dark).toBe(true)
	})

	it('uses the picked look whatever the device says', () => {
		expect(run(settings('dark'), false)).toEqual({ dark: true, color: THEME_COLORS.dark })
		expect(run(settings('light'), true)).toEqual({ dark: false, color: THEME_COLORS.light })
	})

	it('falls back to the device when storage is unreadable or off limits', () => {
		expect(run('not json', true).dark).toBe(true)
		const blocked = themeScript().replace('localStorage.getItem', 'null.getItem')
		expect(run(null, true, blocked).dark).toBe(true)
	})
})
