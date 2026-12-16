import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Opens a page and waits until React has taken it over. Landing pages arrive
 * prerendered, so their buttons are on screen before they work; a click that
 * lands before hydration would do nothing.
 */
export const open = async (page: Page, path: string) => {
	await page.goto(path)
	await waitForApp(page)
}

/** Waits until the page's interactive elements are wired up by React. */
export const waitForApp = async (page: Page) => {
	await page.waitForFunction(() => {
		const el = document.querySelector('main button, main a, header a')
		return !!el && Object.keys(el).some((key) => key.startsWith('__reactProps'))
	})
}

/** Waits until the service worker controls the page, so the app works offline. */
export const waitForServiceWorker = async (page: Page) => {
	await page.waitForFunction(async () => {
		const registration = await navigator.serviceWorker?.ready
		return !!registration?.active && !!navigator.serviceWorker.controller
	})
}

/** The open dialog. */
export const dialog = (page: Page) => page.getByRole('dialog')

/** Starts a fresh Nertz game from its landing page and returns the game's URL. */
export const startNertzGame = async (page: Page) => {
	await open(page, '/nertz')
	await page.getByRole('button', { name: /^(Start a game|New game)$/ }).click()
	await expect(page).toHaveURL(/\/nertz\/[0-9a-f-]{36}$/)
	return page.url()
}

/** Adds one-off players to the game on screen, one at a time. */
export const addPlayers = async (page: Page, names: string[], { save = false } = {}) => {
	for (const name of names) {
		await page.getByRole('button', { name: 'Add players' }).first().click()
		const box = dialog(page)
		await box.getByRole('textbox', { name: /^(Name|Someone new)$/ }).fill(name)
		await box.getByRole('checkbox', { name: /Save to Players/ }).setChecked(save)
		await box.getByRole('button', { name: 'Add to game' }).click()
		await expect(box).toBeHidden()
	}
}

/** Scores the next Nertz round; scores are in the order players joined. */
export const scoreNertzRound = async (page: Page, scores: number[]) => {
	await page.getByRole('button', { name: /^Score round \d+$/ }).click()
	const box = dialog(page)
	for (const [index, score] of scores.entries()) {
		await box.locator(`#score-${index}`).fill(String(score))
	}
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()
}

/** Changes a scored Nertz round's scores. */
export const editNertzRound = async (page: Page, round: number, scores: number[]) => {
	await page.getByRole('button', { name: `Edit round ${round}` }).click()
	const box = dialog(page)
	for (const [index, score] of scores.entries()) {
		await box.locator(`#edit-score-${index}`).fill(String(score))
	}
	await box.getByRole('button', { name: 'Save', exact: true }).click()
	await expect(box).toBeHidden()
}

/** The standings cards, best first. */
export const standings = (page: Page) => page.getByRole('list', { name: 'Standings' })

/** A player's row in the round-by-round table. */
export const tableRow = (page: Page, name: string): Locator =>
	page.getByRole('row').filter({ has: page.getByRole('rowheader', { name }) })

/** The total in a player's round-by-round row. */
export const totalFor = (page: Page, name: string) => tableRow(page, name).locator('td').last()

/** Each player's total from the table, keyed by name. */
export const totals = async (page: Page, names: string[]) =>
	Object.fromEntries(
		await Promise.all(
			names.map(async (name) => [name, Number(await totalFor(page, name).innerText())]),
		),
	) as Record<string, number>

/** The winner banner. */
export const winnerBanner = (page: Page) => page.getByRole('status').filter({ hasText: /wins!/ })

/** Raw saved data for a store, parsed. */
export const readStore = (page: Page, key: string) =>
	page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key)

export const NERTZ_KEY = 'scoreboard-nertz-games'
