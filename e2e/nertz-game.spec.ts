import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import {
	addPlayers,
	dialog,
	editNertzRound,
	NERTZ_KEY,
	open,
	readStore,
	scoreNertzRound,
	standings,
	startNertzGame,
	totals,
	waitForApp,
	winnerBanner,
} from './helpers'

const PLAYERS = ['Ann', 'Ben', 'Cy']

/** Ann reaches 100 in round 3; Ben and Cy trail. */
const playToAWin = async (page: Page) => {
	await scoreNertzRound(page, [40, 10, -4])
	await scoreNertzRound(page, [35, 20, 12])
	await scoreNertzRound(page, [30, 5, 18])
}

test('play a complete game and see the winner', async ({ page }) => {
	await startNertzGame(page)
	await addPlayers(page, PLAYERS)

	await scoreNertzRound(page, [40, 10, -4])
	await scoreNertzRound(page, [35, 20, 12])
	await expect(winnerBanner(page)).toHaveCount(0)
	await expect(page.getByText('Round 2', { exact: true })).toBeVisible()

	await scoreNertzRound(page, [30, 5, 18])

	await expect(winnerBanner(page)).toContainText('Ann wins!')
	await expect(winnerBanner(page)).toContainText('105 points in 3 rounds')
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 105, Ben: 35, Cy: 26 })
	// Standings are best first, and nobody can score a fourth round.
	await expect(standings(page).getByRole('listitem').first()).toContainText('Ann')
	await expect(page.getByRole('button', { name: /^Score round/ })).toHaveCount(0)
	await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible()

	// The landing page counts the win.
	await open(page, '/nertz')
	await expect(page.getByRole('region', { name: 'Saved games' })).toContainText('Ann')
})

test('correcting an earlier round recalculates the standings', async ({ page }) => {
	await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [40, 10, -4])
	await scoreNertzRound(page, [35, 20, 12])
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 75, Ben: 30, Cy: 8 })
	await expect(standings(page).getByRole('listitem').first()).toContainText('Ann')

	// Round 1 was entered against the wrong names: Ben had the 40, Ann the -4.
	await editNertzRound(page, 1, [-4, 40, 10])

	expect(await totals(page, PLAYERS)).toEqual({ Ann: 31, Ben: 60, Cy: 22 })
	await expect(standings(page).getByRole('listitem')).toHaveText([/Ben/, /Ann/, /Cy/])
	await expect(standings(page).getByRole('listitem').first()).toContainText('1st')

	// A correction that pushes someone past the target ends the game.
	await scoreNertzRound(page, [10, 30, 5])
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 41, Ben: 90, Cy: 27 })
	await expect(winnerBanner(page)).toHaveCount(0)
	await editNertzRound(page, 3, [10, 45, 5])
	await expect(winnerBanner(page)).toContainText('Ben wins!')
	await expect(winnerBanner(page)).toContainText('105 points in 3 rounds')

	// And undoing it puts the game back in play.
	await editNertzRound(page, 3, [10, 30, 5])
	await expect(winnerBanner(page)).toHaveCount(0)
	await expect(page.getByRole('button', { name: 'Score round 4' })).toBeVisible()

	// Out-of-range scores are refused, and nothing changes.
	await page.getByRole('button', { name: 'Edit round 2' }).click()
	await dialog(page).locator('#edit-score-1').fill('60')
	await dialog(page).getByRole('button', { name: 'Save', exact: true }).click()
	await expect(dialog(page).getByRole('alert')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog(page)).toBeHidden()

	// The fixes survive a reload.
	await page.reload()
	await waitForApp(page)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 41, Ben: 90, Cy: 27 })
})

test('a rematch leaves the finished game untouched', async ({ page }) => {
	const firstUrl = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await playToAWin(page)
	await expect(winnerBanner(page)).toContainText('Ann wins!')
	const firstId = firstUrl.split('/').pop()!
	const before = (await readStore(page, NERTZ_KEY)).state.games.value.find(
		([id]: [string]) => id === firstId,
	)[1]

	await open(page, '/nertz')
	await expect(page.getByText(/Same table: Ann, Ben,? (and|&) Cy/)).toBeVisible()
	await page.getByRole('button', { name: 'Rematch' }).click()
	await expect(page).toHaveURL(/\/nertz\/[0-9a-f-]{36}$/)
	expect(page.url()).not.toBe(firstUrl)

	// The rematch starts everyone at zero, same seats.
	await expect(page.getByText('Not started')).toBeVisible()
	await expect(standings(page).getByRole('listitem')).toHaveText([/Ann/, /Ben/, /Cy/])
	for (const card of await standings(page).getByRole('listitem').all()) {
		await expect(card).toContainText('No rounds yet')
	}
	await scoreNertzRound(page, [5, 50, 7])

	// The first game still says what it said.
	await open(page, firstUrl)
	await expect(winnerBanner(page)).toContainText('Ann wins!')
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 105, Ben: 35, Cy: 26 })
	const after = (await readStore(page, NERTZ_KEY)).state.games.value.find(
		([id]: [string]) => id === firstId,
	)[1]
	expect(after.players).toEqual(before.players)
	expect(after.rounds).toBe(before.rounds)
	expect(after.completedAt).toEqual(before.completedAt)

	// The Play again button under the banner works the same way.
	await page.getByRole('button', { name: 'Play again' }).click()
	await expect(page).toHaveURL(/\/nertz\/[0-9a-f-]{36}$/)
	expect(page.url()).not.toBe(firstUrl)
	await open(page, firstUrl)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 105, Ben: 35, Cy: 26 })
})

test('the result image and text follow a corrected score', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write'])
	await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await playToAWin(page)
	await expect(winnerBanner(page)).toContainText('105 points')

	// Desktop Chromium has no share sheet, so the page offers copy + save.
	const saveImage = async () => {
		const [download] = await Promise.all([
			page.waitForEvent('download'),
			page.getByRole('button', { name: 'Save image' }).click(),
		])
		expect(download.suggestedFilename()).toMatch(/nertz.*\.png$/i)
		return readFile((await download.path())!)
	}
	const copyResult = async () => {
		await page.getByRole('button', { name: 'Copy result' }).click()
		await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible()
		return page.evaluate(() => navigator.clipboard.readText())
	}

	const original = await saveImage()
	expect(await copyResult()).toContain('105')

	// Ann's round 3 was really 50, not 30.
	await editNertzRound(page, 3, [50, 5, 18])
	await expect(winnerBanner(page)).toContainText('Ann wins!')
	await expect(winnerBanner(page)).toContainText('125 points in 3 rounds')

	const text = await copyResult()
	expect(text).toContain('125')
	expect(text).not.toContain('105')

	// The picture is redrawn for the new score: a valid PNG, and not the old one.
	await expect(async () => {
		const corrected = await saveImage()
		expect(corrected.subarray(1, 4).toString()).toBe('PNG')
		expect(corrected.readUInt32BE(16)).toBe(1080)
		expect(corrected.equals(original)).toBe(false)
	}).toPass()
})

test('a saved game reloads and opens straight from its URL', async ({ page, context }) => {
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [12, 7, -2])

	await page.reload()
	await waitForApp(page)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 12, Ben: 7, Cy: -2 })

	// A fresh tab typing the address in (the server sends nertz.html for it).
	const fresh = await context.newPage()
	const response = await fresh.goto(url)
	expect(response?.status()).toBe(200)
	await waitForApp(fresh)
	await expect(fresh.getByRole('heading', { name: 'Nertz!' })).toBeVisible()
	expect(await totals(fresh, PLAYERS)).toEqual({ Ann: 12, Ben: 7, Cy: -2 })
	await expect(fresh.getByRole('button', { name: 'Score round 2' })).toBeVisible()
	// The landing page's prerendered HTML never shows through.
	await expect(fresh.getByRole('heading', { name: 'Deal me in' })).toHaveCount(0)

	// An id that doesn't exist gets the not-found screen, not a crash.
	await fresh.goto('/nertz/00000000-0000-4000-8000-000000000000')
	await waitForApp(fresh)
	await expect(fresh.getByRole('heading', { name: 'Game not found' })).toBeVisible()
})
