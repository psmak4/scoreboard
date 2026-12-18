import { expect, test } from '@playwright/test'
import { addPlayers, dialog, open, totals } from './helpers'

/*
 * Skull King: bids go in before the round, tricks and bonus cards after, and
 * the app does the scoring. Rounds that couldn't happen are refused.
 */

test('Skull King: bid, score with a bonus, and catch a miscount', async ({ page }) => {
	await open(page, '/skull-king')
	await page.getByRole('button', { name: /^(Start a game|New game)$/ }).click()
	await expect(page).toHaveURL(/\/skull-king\/[0-9a-f-]{36}$/)
	await addPlayers(page, ['Ann', 'Ben', 'Cy'])
	await expect(page.getByText('Deal 1 card')).toBeVisible()

	// Round 1: bids first.
	await page.getByRole('button', { name: 'Enter bids' }).click()
	let box = dialog(page)
	await box
		.getByRole('radiogroup', { name: 'Ann’s bid' })
		.getByRole('radio', { name: '1' })
		.click()
	await box
		.getByRole('radiogroup', { name: 'Ben’s bid' })
		.getByRole('radio', { name: '0' })
		.click()
	await box
		.getByRole('radiogroup', { name: 'Cy’s bid' })
		.getByRole('radio', { name: '0' })
		.click()
	await box.getByRole('button', { name: 'Save bids' }).click()
	await expect(box).toBeHidden()
	await expect(page.getByText('Bid 1')).toBeVisible()

	// Then the tricks: nobody took the trick, which can't happen.
	await page.getByRole('button', { name: 'Score round 1' }).click()
	box = dialog(page)
	for (const name of ['Ann', 'Ben', 'Cy']) {
		await box
			.getByRole('radiogroup', { name: `Tricks ${name} won` })
			.getByRole('radio', { name: '0' })
			.click()
	}
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box.getByRole('alert')).toHaveText(
		"That's only 0 of 1 tricks. Every trick goes to someone.",
	)

	// Ann made it, with a black 14 captured.
	await box.getByRole('button', { name: 'Ann made their bid' }).click()
	const ann = box.getByRole('group', { name: 'Ann' })
	await ann.getByRole('button', { name: 'Bonus cards' }).click()
	await ann.getByRole('switch', { name: /Black 14/ }).click()
	await expect(box.getByLabel('Ann’s round score')).toHaveText('+40')
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()

	// Ann 20 + 20, zero bids made with 1 card are worth 10.
	expect(await totals(page, ['Ann', 'Ben', 'Cy'])).toEqual({ Ann: 40, Ben: 10, Cy: 10 })
	await expect(page.getByText('Deal 2 cards')).toBeVisible()
})
