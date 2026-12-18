/**
 * Light or dark, picked in the footer and kept with the other settings
 * (`scoreboard-settings`). "system" follows the device's own setting.
 *
 * This file is also read by seo-plugin.ts, which puts `themeScript()` at the
 * top of every page's head, so keep it free of imports.
 */
export type ThemeChoice = 'system' | 'light' | 'dark'

/** The browser bar color for each look; the page backgrounds in index.css. */
export const THEME_COLORS = { light: '#fff4d6', dark: '#1f1d33' } as const

const SETTINGS_KEY = 'scoreboard-settings'
const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Sets the `dark` class and the browser bar color. Self-contained: see themeScript. */
function paintTheme(dark: boolean, colors: { light: string; dark: string }) {
	const root = document.documentElement
	root.classList.toggle('dark', dark)
	const meta = document.querySelector('meta[name="theme-color"]')
	if (meta) meta.setAttribute('content', dark ? colors.dark : colors.light)
}

/** The saved choice from the settings' raw text; anything unreadable is "system". */
function savedChoice(raw: string | null) {
	try {
		const theme = raw && JSON.parse(raw).state.theme
		return theme === 'light' || theme === 'dark' ? theme : 'system'
	} catch {
		return 'system'
	}
}

/**
 * The inline head script that sets the look before anything paints, so a
 * dark-mode player never sees a flash of the light page. Kept tiny and
 * dependency free: it runs before the app's JavaScript has loaded.
 */
export const themeScript = () =>
	`(function(){var paint=${paintTheme.toString()},saved=${savedChoice.toString()},c='system';try{c=saved(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)}))}catch(e){}var dark=c==='dark'||(c==='system'&&!!window.matchMedia&&matchMedia(${JSON.stringify(DARK_QUERY)}).matches);paint(dark,${JSON.stringify(THEME_COLORS)})})()`

const prefersDark = () => typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches

export const isDark = (choice: ThemeChoice) =>
	choice === 'dark' || (choice === 'system' && prefersDark())

/**
 * Keeps the page's look in step with the choice from `subscribe` and, while
 * that's "system", with the device's setting. Returns a function that stops.
 */
export const followTheme = (
	current: () => ThemeChoice,
	subscribe: (onChange: () => void) => () => void,
) => {
	const apply = () => paintTheme(isDark(current()), THEME_COLORS)
	apply()
	const media = typeof matchMedia === 'function' ? matchMedia(DARK_QUERY) : undefined
	media?.addEventListener('change', apply)
	const unsubscribe = subscribe(apply)
	return () => {
		media?.removeEventListener('change', apply)
		unsubscribe()
	}
}
