import { expect, test, type Page } from '@playwright/test'
import { addPlayers, dialog, open, totals } from './helpers'

/*
 * Instead of adding up a hand in your head, tap the cards left in it. The
 * picker knows each game's card values and how many of each card the deck
 * holds, across every hand being scored at once.
 */

const startGame = async (page: Page, path: string) => {
	await open(page, path)
	await page.getByRole('button', { name: /^(Start a game|New game)$/ }).click()
	await expect(page).toHaveURL(new RegExp(`${path}/[0-9a-f-]{36}$`))
}

const tap = async (page: Page, card: RegExp, times = 1) => {
	const button = dialog(page).getByRole('button', { name: card }).first()
	for (let i = 0; i < times; i++) await button.click()
}

test('Five Crowns: tap a hand, wilds and jokers count extra', async ({ page }) => {
	await startGame(page, '/five-crowns')
	await addPlayers(page, ['Ann', 'Ben'])
	await page.getByRole('button', { name: /^Score round 1$/ }).click()
	const box = dialog(page)

	await box.getByRole('button', { name: 'Tap the cards in Ann’s hand' }).click()
	// Round 1 deals 3 cards and 3s are wild: a wild 3 (20) + a King (13) + a Joker (50).
	await tap(page, /^Add 3 \(wild\), 20 points/)
	await tap(page, /^Add King, 13 points/)
	await tap(page, /^Add Joker, 50 points/)
	await expect(box.locator('#score-0')).toHaveText('83')

	// A fourth card is more than was dealt.
	await tap(page, /^Add 4, 4 points/)
	await expect(box.getByRole('alert')).toHaveText('A hand holds at most 3 cards here.')

	// Take the King back out, then put a 7 in its place.
	await box.getByRole('button', { name: /^Take out King/ }).click()
	await tap(page, /^Add 7, 7 points/)
	await expect(box.locator('#score-0')).toHaveText('77')

	await box.getByRole('button', { name: 'Ben went out' }).click()
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()
	expect(await totals(page, ['Ann', 'Ben'])).toEqual({ Ann: 77, Ben: 0 })
})

test('Phase 10: the deck runs out of Wilds across every hand', async ({ page }) => {
	await startGame(page, '/phase10')
	await addPlayers(page, ['Ann', 'Ben', 'Cy'])
	await page.getByRole('button', { name: /^Score round 1$/ }).click()
	const box = dialog(page)

	await box.getByRole('button', { name: 'Tap the cards in Ann’s hand' }).click()
	await tap(page, /^Add Wild, 25 points/, 6)
	await box.getByRole('button', { name: 'Tap the cards in Ben’s hand' }).click()
	const benPicker = box.getByRole('group', { name: 'Cards in Ben’s hand' })
	await benPicker.getByRole('button', { name: /^Add Wild/ }).click()
	await benPicker.getByRole('button', { name: /^Add Wild/ }).click()
	await benPicker.getByRole('button', { name: /^Add Wild/ }).click()
	await expect(benPicker.getByRole('alert')).toHaveText(
		'The deck only has 8 Wilds between all the hands.',
	)
	await benPicker.getByRole('button', { name: /^Add 11, 10 points/ }).click()
	await expect(box.locator('#points-0')).toHaveText('150')
	await expect(box.locator('#points-1')).toHaveText('60')

	await box.locator('#points-2').fill('0')
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()
})

test('Rummy: tapped hands go to whoever went out', async ({ page }) => {
	await startGame(page, '/rummy')
	await addPlayers(page, ['Ann', 'Ben'])
	await page.getByRole('button', { name: /^Score hand 1$/ }).click()
	const box = dialog(page)
	await box.getByText('Ann', { exact: true }).click()
	await box.getByRole('button', { name: 'Tap the cards in Ben’s hand' }).click()
	await tap(page, /^Add Ace, 1 points/)
	await tap(page, /^Add Queen, 10 points/, 2)
	await expect(box.getByText('Ann scores 21')).toBeVisible()
	await box.getByRole('button', { name: 'Save hand' }).click()
	await expect(box).toBeHidden()
})
