import { expect, test } from '@playwright/test'
import {
	addPlayers,
	scoreNertzRound,
	startNertzGame,
	totals,
	waitForApp,
	waitForServiceWorker,
} from './helpers'

// These tests change what the server sends for sw.js, so they run one at a
// time on their own server (see playwright.config.ts).
test.describe.configure({ mode: 'serial' })

test.beforeEach(async ({ request }) => {
	await request.post('/__e2e/reset')
})

test('a game in progress survives a service worker update and reload', async ({
	page,
	request,
}) => {
	const url = await startNertzGame(page)
	await waitForServiceWorker(page)
	await addPlayers(page, ['Ann', 'Ben', 'Cy'])
	await scoreNertzRound(page, [22, 8, -3])
	const firstWorker = await page.evaluate(
		async () => (await navigator.serviceWorker.getRegistration())?.active?.scriptURL,
	)
	expect(firstWorker).toBeTruthy()

	// A new deploy lands, and the app's update check finds it.
	await request.post('/__e2e/bump-sw')
	await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update())
	const bar = page
		.getByRole('status')
		.filter({ hasText: 'A new version of Scoreboard is ready.' })
	await expect(bar).toBeVisible({ timeout: 15_000 })

	// The old version keeps working while the bar waits; nothing swaps mid-round.
	await scoreNertzRound(page, [14, 30, 6])
	expect(await totals(page, ['Ann', 'Ben', 'Cy'])).toEqual({ Ann: 36, Ben: 38, Cy: 3 })

	await Promise.all([
		page.waitForEvent('load'),
		bar.getByRole('button', { name: 'Reload' }).click(),
	])
	await waitForApp(page)

	// Same game, same scores, now on the new version with nothing left waiting.
	expect(page.url()).toBe(url)
	expect(await totals(page, ['Ann', 'Ben', 'Cy'])).toEqual({ Ann: 36, Ben: 38, Cy: 3 })
	await expect(page.getByRole('button', { name: 'Score round 3' })).toBeVisible()
	await expect(bar).toHaveCount(0)
	await expect
		.poll(() =>
			page.evaluate(async () => {
				const registration = await navigator.serviceWorker.getRegistration()
				return {
					waiting: !!registration?.waiting,
					controlled: !!navigator.serviceWorker.controller,
				}
			}),
		)
		.toEqual({ waiting: false, controlled: true })

	// And it carries on: the next round saves as normal.
	await scoreNertzRound(page, [40, 12, 10])
	await page.reload()
	await waitForApp(page)
	expect(await totals(page, ['Ann', 'Ben', 'Cy'])).toEqual({ Ann: 76, Ben: 50, Cy: 13 })
})

test('tapping Later keeps playing on the current version', async ({ page, request }) => {
	await startNertzGame(page)
	await waitForServiceWorker(page)
	await addPlayers(page, ['Ann', 'Ben'])

	await request.post('/__e2e/bump-sw')
	await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update())
	const bar = page
		.getByRole('status')
		.filter({ hasText: 'A new version of Scoreboard is ready.' })
	await expect(bar).toBeVisible({ timeout: 15_000 })
	await bar.getByRole('button', { name: 'Later' }).click()
	await expect(bar).toHaveCount(0)

	await scoreNertzRound(page, [10, 20])
	expect(await totals(page, ['Ann', 'Ben'])).toEqual({ Ann: 10, Ben: 20 })
})
