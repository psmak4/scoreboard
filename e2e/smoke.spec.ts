import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { open } from './helpers'

/**
 * A quick pass over every page: it loads, nothing throws, and each game can
 * start a new game. Game pages come from the built _redirects (each game gets
 * a `/<game>/*` rule to its own HTML file), so a new game is covered without touching this file.
 */
const GAME_PATHS = readFileSync(new URL('../dist/_redirects', import.meta.url), 'utf8')
	.split('\n')
	.map((line) => line.trim().split(/\s+/))
	// Rules to another site (usage counts go to PostHog) aren't pages of ours.
	.filter(([from, to]) => /^\/[a-z0-9-]+\/\*$/.test(from ?? '') && to?.startsWith('/'))
	.map(([from]) => from!.slice(0, -2))

/** Fails the test on any uncaught error or console error. */
const watchForErrors = (page: Page) => {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})
	return errors
}

const noErrorScreen = async (page: Page) =>
	expect(page.getByRole('heading', { name: 'Something went wrong' })).toHaveCount(0)

test('finds every game', () => {
	expect(GAME_PATHS.length).toBeGreaterThanOrEqual(17)
	expect(GAME_PATHS).toContain('/nertz')
})

for (const path of [
	'/',
	'/about',
	'/players',
	'/privacy',
	'/contact',
	'/how-to-play',
	'/score-sheets',
]) {
	test(`${path} loads`, async ({ page }) => {
		const errors = watchForErrors(page)
		await open(page, path)
		await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
		await noErrorScreen(page)
		expect(errors).toEqual([])
	})
}

test('an unknown page shows the not-found screen', async ({ page }) => {
	await open(page, '/no-such-page')
	await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
	await noErrorScreen(page)
	await expect(page.getByRole('link', { name: /home|games/i }).first()).toBeVisible()
})

for (const path of GAME_PATHS) {
	test(`${path}: landing page loads and starts a game`, async ({ page }) => {
		const errors = watchForErrors(page)
		await open(page, path)
		await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
		await expect(page.getByRole('heading', { name: 'How scoring works' })).toBeVisible()

		await page.getByRole('button', { name: 'Start a game' }).click()
		await expect(page).toHaveURL(new RegExp(`${path}/[0-9a-f-]{36}$`))
		await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
		await noErrorScreen(page)

		// The new game is saved: it opens again straight from its address.
		const gameUrl = page.url()
		await open(page, gameUrl)
		await expect(page).toHaveURL(gameUrl)
		await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
		await noErrorScreen(page)
		await expect(page.getByRole('heading', { name: 'Game not found' })).toHaveCount(0)

		// And its history page opens.
		await open(page, `${path}/games`)
		await noErrorScreen(page)
		expect(errors).toEqual([])
	})
}

/** Every game's how-to-play page, from the built _redirects (Wild Card, any game at all, has none). */
const HOW_TO_PLAY_PATHS = readFileSync(new URL('../dist/_redirects', import.meta.url), 'utf8')
	.split('\n')
	.map((line) => line.trim().split(/\s+/)[0] ?? '')
	.filter((from) => /^\/[a-z0-9-]+\/how-to-play$/.test(from))

test('every game but Wild Card has a how-to-play page', () => {
	expect(HOW_TO_PLAY_PATHS.length).toBe(GAME_PATHS.length - 1)
	expect(HOW_TO_PLAY_PATHS).not.toContain('/wild-card/how-to-play')
})

for (const path of HOW_TO_PLAY_PATHS) {
	test(`${path} loads, and links back to the score keeper`, async ({ page }) => {
		const errors = watchForErrors(page)
		await open(page, path)
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^How to play /)
		await expect(page.getByRole('heading', { name: 'Common questions' })).toBeVisible()
		await noErrorScreen(page)

		// "Keep score for <game>" goes to the game's landing page, whose rules card links back.
		const gamePath = path.replace('/how-to-play', '')
		await page.getByRole('link', { name: /^Keep score for / }).click()
		await expect(page).toHaveURL(new RegExp(`${gamePath}$`))
		await page.getByRole('link', { name: /^How to play / }).click()
		await expect(page).toHaveURL(new RegExp(`${path}$`))
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^How to play /)
		expect(errors).toEqual([])
	})
}

/** Every game's printable score sheet, from the built _redirects. */
const SCORE_SHEET_PATHS = readFileSync(new URL('../dist/_redirects', import.meta.url), 'utf8')
	.split('\n')
	.map((line) => line.trim().split(/\s+/)[0] ?? '')
	.filter((from) => /^\/[a-z0-9-]+\/score-sheet$/.test(from))

test('every game has a printable score sheet', () => {
	expect(SCORE_SHEET_PATHS.length).toBe(GAME_PATHS.length)
})

for (const path of SCORE_SHEET_PATHS) {
	test(`${path} loads, prints only the sheet, and links to the score keeper`, async ({
		page,
	}) => {
		const errors = watchForErrors(page)
		await open(page, path)
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(/ score sheet$/)
		const sheet = page.getByRole('article', { name: / score sheet$/ })
		await expect(sheet).toBeVisible()
		await expect(sheet.getByRole('img', { name: /^QR code/ })).toBeVisible()
		await noErrorScreen(page)

		// More players, more columns (games with a fixed table have no picker).
		const picker = page.getByRole('radiogroup', { name: 'Players' })
		if (await picker.isVisible()) {
			const before = await sheet.locator('thead tr').first().locator('th').count()
			await picker.getByRole('radio').last().click()
			const after = await sheet.locator('thead tr').first().locator('th').count()
			expect(after).toBeGreaterThanOrEqual(before)
		}

		// On paper: the sheet alone, nothing else from the page.
		await page.emulateMedia({ media: 'print' })
		await expect(sheet).toBeVisible()
		await expect(page.getByRole('button', { name: /Print/ })).toBeHidden()
		await expect(page.getByRole('contentinfo')).toBeHidden()
		await page.emulateMedia({ media: 'screen' })

		const gamePath = path.replace('/score-sheet', '')
		await page.getByRole('link', { name: /^Keep score for / }).click()
		await expect(page).toHaveURL(new RegExp(`${gamePath}$`))
		await page
			.getByRole('link', { name: /score sheet$/ })
			.first()
			.click()
		await expect(page).toHaveURL(new RegExp(`${path}$`))
		expect(errors).toEqual([])
	})
}

test('a QR code scan opens the game and tidies the address', async ({ page }) => {
	await open(page, '/yahtzee?utm_source=score-sheet')
	await expect(page).toHaveURL(/\/yahtzee$/)
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
