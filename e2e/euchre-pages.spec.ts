import { expect, test } from '@playwright/test'
import { open } from './helpers'

test('Euchre score sheets: every layout prints on one page', async ({ page }) => {
	await open(page, '/euchre/score-sheet')
	for (const layout of ['One game', 'Four games', 'Tally cards']) {
		await page.getByRole('radio', { name: layout }).click()
		await expect(page.getByRole('article', { name: /score sheet$/ })).toBeVisible()
		for (const format of ['Letter', 'A4']) {
			const pdf = (await page.pdf({ format, preferCSSPageSize: false })).toString('latin1')
			expect(pdf.match(/\/Type\s*\/Page\b/g), `${layout} on ${format}`).toHaveLength(1)
		}
	}
})

test('the Euchre landing page explains scoring and links to the sheets', async ({ page }) => {
	await open(page, '/euchre')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Euchre scoreboard and score keeper',
	)
	await expect(page.getByRole('heading', { name: 'How to keep score in Euchre' })).toBeVisible()
	await page.getByRole('link', { name: 'Euchre score sheets and tally cards' }).click()
	await expect(page).toHaveURL(/\/euchre\/score-sheet$/)
})
