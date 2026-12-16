import { expect, test } from '@playwright/test'
import {
	addPlayers,
	open,
	scoreNertzRound,
	startNertzGame,
	totals,
	waitForApp,
	waitForServiceWorker,
	winnerBanner,
} from './helpers'

const PLAYERS = ['Ann', 'Ben']

test('a whole game can be played offline once the app has loaded', async ({ page, context }) => {
	// First visit online: the service worker installs and caches the whole app.
	await open(page, '/')
	await waitForServiceWorker(page)

	await context.setOffline(true)
	expect(await page.evaluate(() => navigator.onLine)).toBe(false)
	// The network really is gone: anything the service worker didn't cache fails.
	expect(
		await page.evaluate(() =>
			fetch('/og/nertz.png').then(
				() => 'loaded',
				() => 'failed',
			),
		),
	).toBe('failed')

	// Opening the game cold, with no network at all, comes from the cache.
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [30, 12])
	await scoreNertzRound(page, [41, 20])

	// A reload mid-game, still offline: the saved game URL falls back to the cached app.
	await page.reload()
	await waitForApp(page)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 71, Ben: 32 })

	await scoreNertzRound(page, [33, 9])
	await expect(winnerBanner(page)).toContainText('Ann wins!')
	await expect(winnerBanner(page)).toContainText('104 points in 3 rounds')

	// Other pages still open from the cache too.
	await open(page, '/nertz')
	await expect(page.getByRole('region', { name: 'Saved games' })).toBeVisible()
	await open(page, '/')
	await expect(page.getByRole('link', { name: /Play Nertz/ }).first()).toBeVisible()

	// Back online, nothing was lost.
	await context.setOffline(false)
	await open(page, url)
	await expect(winnerBanner(page)).toContainText('Ann wins!')
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 104, Ben: 41 })
})
