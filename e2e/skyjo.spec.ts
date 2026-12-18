import { expect, test } from '@playwright/test'
import { addPlayers, dialog, open, standings, tableRow } from './helpers'

/*
 * Skyjo: players enter what's left in their grids and pick who ended the
 * round; the app doubles the ender when they don't have the lowest score on
 * their own, and the lowest total wins once someone reaches the target.
 */

test('Skyjo: a whole game with the round ender doubled', async ({ page }) => {
	await open(page, '/skyjo')
	await page.getByRole('button', { name: /^(Start a game|New game)$/ }).click()
	await expect(page).toHaveURL(/\/skyjo\/[0-9a-f-]{36}$/)
	await addPlayers(page, ['Ann', 'Ben', 'Cy'])

	// Play to 50 for a short game.
	await page.getByRole('button', { name: 'Change target and house rules' }).click()
	await dialog(page).getByLabel('Play to').fill('50')
	await dialog(page).getByRole('button', { name: 'Save' }).click()
	await expect(dialog(page)).toBeHidden()

	// Round 1: Ann ends with 12 but Ben has 9, so Ann's 12 doubles.
	await page.getByRole('button', { name: 'Score round 1' }).click()
	const box = dialog(page)
	await box.locator('#skyjo-score-0').fill('12')
	await box.locator('#skyjo-score-1').fill('9')
	await box.locator('#skyjo-score-2').fill('20')
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box.getByRole('alert')).toContainText('Pick who ended the round')
	await box.getByRole('radio', { name: 'Ann' }).click()
	await expect(box.getByRole('status')).toContainText('their 12 doubles to 24')
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()
	await expect(tableRow(page, 'Ann')).toContainText('24')

	// A grid can't score below −16.
	await page.getByRole('button', { name: 'Score round 2' }).click()
	await box.getByRole('radio', { name: 'Ben' }).click()
	await box.locator('#skyjo-score-0').fill('-17')
	await box.locator('#skyjo-score-1').fill('3')
	await box.locator('#skyjo-score-2').fill('31')
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box.getByRole('alert')).toContainText('lowest grid in Skyjo is -16')

	// Tap Ann's cards instead: two −2s and a 1 come to −3.
	await box.getByRole('button', { name: 'Tap the cards in Ann’s grid' }).click()
	await box.getByRole('button', { name: /^Add −2, -2 points/ }).click()
	await box.getByRole('button', { name: /^Add −2, -2 points/ }).click()
	await box.getByRole('button', { name: /^Add 1, 1 points/ }).click()
	await expect(box.locator('#skyjo-score-0')).toHaveText('-3')
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()

	// Ben ended on 3 but Ann's −3 is lower, so Ben's 3 doubles too. Cy is
	// over 50 now, and Ben has the lowest total: 9 + 6.
	await expect(page.getByRole('status').first()).toContainText('Ben wins!')
	await expect(standings(page).getByRole('listitem').first()).toContainText('Ben')
	await expect(standings(page).getByRole('listitem').first()).toContainText('15')
})
