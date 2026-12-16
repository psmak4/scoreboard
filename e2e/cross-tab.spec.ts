import { expect, test, type BrowserContext } from '@playwright/test'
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
 * Open tabs stay in step: a tab reloads a game type's saves as soon as another
 * tab saves them, and every save merges with whatever another tab saved since
 * (see mapAndDateStorage in src/lib/persist-storage.ts), so a tab that hasn't
 * caught up can't write over another tab's games.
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

test('an open tab shows rounds saved in another tab right away', async ({ page, context }) => {
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [10, 5])

	const tabB = await context.newPage()
	await open(tabB, url)
	await page.bringToFront()
	await scoreNertzRound(page, [20, 6])
	await tabB.bringToFront()

	// No reload needed: tab B moves on to round 3 by itself.
	await expect(tabB.getByRole('button', { name: 'Score round 3' })).toBeVisible()
	expect(await totals(tabB, PLAYERS)).toEqual({ Ann: 30, Ben: 11 })
})

test('a second tab scores after the rounds saved in the first', async ({ page, context }) => {
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [10, 5])

	const tabB = await context.newPage()
	await open(tabB, url)

	await page.bringToFront()
	await scoreNertzRound(page, [20, 6]) // tab A: round 2
	await tabB.bringToFront()
	await scoreNertzRound(tabB, [1, 1]) // tab B, which had round 1 open, scores the next one

	// Tab B caught up before it saved, so its round is round 3, after tab A's round 2.
	await page.bringToFront()
	await page.reload()
	await waitForApp(page)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 31, Ben: 12 })
	await expect(page.getByRole('button', { name: 'Score round 4' })).toBeVisible()
})

test('a tab on one game leaves a different game from another tab alone', async ({
	page,
	context,
}) => {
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

	// ...and the new game is still saved, scores and all.
	const newId = newGame.split('/').pop()!
	await page.bringToFront()
	const saved = await readStore(page, NERTZ_KEY)
	expect(saved.state.games.value.map(([id]: [string]) => id)).toContain(newId)
	await open(page, newGame)
	expect(await totals(page, ['Cy', 'Di'])).toEqual({ Cy: 30, Di: 25 })
})

/** Opens a tab that never hears about other tabs' saves, like one that's asleep or slow. */
const deafTab = async (context: BrowserContext) => {
	const tab = await context.newPage()
	await tab.addInitScript(() => {
		window.addEventListener('storage', (event) => event.stopImmediatePropagation(), true)
	})
	return tab
}

test('a tab that missed the update still keeps the other tab’s new game', async ({
	page,
	context,
}) => {
	const oldGame = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	const tabB = await deafTab(context)
	await open(tabB, oldGame)

	await page.bringToFront()
	const newGame = await startNertzGame(page)
	await addPlayers(page, ['Cy', 'Di'])
	await scoreNertzRound(page, [30, 25])

	// Tab B still thinks the new game doesn't exist when it saves.
	await tabB.bringToFront()
	await scoreNertzRound(tabB, [4, 2])
	// Its save merged in the other tab's game, and it now shows it too.
	await open(tabB, newGame)
	expect(await totals(tabB, ['Cy', 'Di'])).toEqual({ Cy: 30, Di: 25 })

	await page.bringToFront()
	await open(page, oldGame)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 4, Ben: 2 })
})

test('when two tabs change the same game at once, the later change wins', async ({
	page,
	context,
}) => {
	const url = await startNertzGame(page)
	await addPlayers(page, PLAYERS)
	await scoreNertzRound(page, [10, 5])
	const tabB = await deafTab(context)
	await open(tabB, url)

	await page.bringToFront()
	await scoreNertzRound(page, [20, 6])
	// Tab B never heard about that round, so it scores its own round 2 on top of round 1.
	await tabB.bringToFront()
	await scoreNertzRound(tabB, [1, 1])

	// Each game is kept whole, so the later save is the one that stays, in both tabs.
	await page.bringToFront()
	await expect(page.getByRole('button', { name: 'Score round 3' })).toBeVisible()
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 11, Ben: 6 })
	await page.reload()
	await waitForApp(page)
	expect(await totals(page, PLAYERS)).toEqual({ Ann: 11, Ben: 6 })
})
