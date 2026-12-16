import { expect, test } from '@playwright/test'
import {
	addPlayers,
	NERTZ_KEY,
	open,
	readStore,
	scoreNertzRound,
	startNertzGame,
	totals,
	waitForApp,
} from './helpers'

/*
 * Scoreboard doesn't sync open tabs. Each tab loads the saved games once, and
 * every save writes that tab's whole copy of a game type's saves back to
 * localStorage. So a tab left open on an older copy wipes out what another tab
 * saved since, for every game of that type, the moment it saves anything.
 *
 * The tests marked test.fail() describe how it should behave and are expected
 * to fail today. When tab syncing lands they'll start passing, and Playwright
 * will flag them: remove the test.fail() line then.
 */

const PLAYERS = ['Ann', 'Ben']

test('a reload picks up what another tab saved', async ({ page, context }) => {
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [10, 5])

	const tabB = await context.newPage()
	await open(tabB, url)
	expect(await totals(tabB, PLAYERS)).toEqual({ Ann: 10, Ben: 5 })

	await page.bringToFront()
	await scoreNertzRound(page, [20, 6])
	await tabB.bringToFront()
	await tabB.reload()
	await waitForApp(tabB)
	expect(await totals(tabB, PLAYERS)).toEqual({ Ann: 30, Ben: 11 })
})

test('today: an open tab does not see rounds saved in another tab', async ({ page, context }) => {
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [10, 5])

	const tabB = await context.newPage()
	await open(tabB, url)
	await page.bringToFront()
	await scoreNertzRound(page, [20, 6])
	await tabB.bringToFront()

	// Tab B keeps showing round 1 only, and offers to score round 2 again.
	await tabB.waitForTimeout(500)
	expect(await totals(tabB, PLAYERS)).toEqual({ Ann: 10, Ben: 5 })
	await expect(tabB.getByRole('button', { name: 'Score round 2' })).toBeVisible()
})

test('a stale tab should not overwrite rounds saved in another tab', async ({ page, context }) => {
	test.fail(true, 'Known issue: tabs do not sync, and the last tab to save wins')

	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [10, 5])

	const tabB = await context.newPage()
	await open(tabB, url)

	await page.bringToFront()
	await scoreNertzRound(page, [20, 6]) // tab A: round 2
	await tabB.bringToFront()
	await scoreNertzRound(tabB, [1, 1]) // tab B, still on round 1, saves its own round 2

	// Today tab B's save replaces tab A's round 2: Ann 11, Ben 6 after a reload.
	await page.bringToFront()
	await page.reload()
	await waitForApp(page)
	expect(await totals(page, PLAYERS)).not.toEqual({ Ann: 11, Ben: 6 })
})

test('a tab on one game should not wipe out a different game saved in another tab', async ({
	page,
	context,
}) => {
	test.fail(true, 'Known issue: each save writes the tab’s whole copy of that game type')

	// Tab B opens an older game, then tab A starts and plays a new one.
	const oldGame = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	const tabB = await context.newPage()
	await open(tabB, oldGame)

	await page.bringToFront()
	const newGame = await startNertzGame(page)
	await addPlayers(page, ['Cy', 'Di'])
	await scoreNertzRound(page, [30, 25])

	// Tab B saves something in the old game...
	await tabB.bringToFront()
	await scoreNertzRound(tabB, [4, 2])

	// ...and today the new game is gone from the saves (it opens the not-found screen).
	const newId = newGame.split('/').pop()!
	await page.bringToFront()
	const saved = await readStore(page, NERTZ_KEY)
	expect(saved.state.games.value.map(([id]: [string]) => id)).toContain(newId)
	await open(page, newGame)
	expect(await totals(page, ['Cy', 'Di'])).toEqual({ Cy: 30, Di: 25 })
})
