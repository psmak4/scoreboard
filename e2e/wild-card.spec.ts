import { expect, test, type Page } from '@playwright/test'
import { addPlayers, dialog, open, standings, totals, winnerBanner } from './helpers'

const PLAYERS = ['Ann', 'Ben']

/** Scores the next round; `null` leaves that player's box blank (sat out). */
const scoreRound = async (page: Page, scores: (number | null)[]) => {
	await page.getByRole('button', { name: /^Score round \d+$/ }).click()
	const box = dialog(page)
	for (const [index, score] of scores.entries()) {
		if (score === null) continue
		await box.locator(`#score-${index}`).fill(String(Math.abs(score)))
		// Phones have no minus key, so negatives go through the ± button.
		if (score < 0)
			await box
				.getByRole('button', { name: /plus and minus/ })
				.nth(index)
				.click()
	}
	await box.getByRole('button', { name: 'Save round' }).click()
	await expect(box).toBeHidden()
}

test('name a game, play low-wins to a set number of rounds, and share the win', async ({
	page,
}) => {
	await open(page, '/wild-card')
	await page.getByRole('button', { name: 'Start a game' }).click()
	await expect(page).toHaveURL(/\/wild-card\/[0-9a-f-]{36}$/)

	await page.getByRole('button', { name: 'Name it & set rules' }).click()
	const setup = dialog(page)
	await setup.getByRole('textbox', { name: 'What are you playing?' }).fill('Hand and Foot')
	await setup.getByRole('radio', { name: 'Lowest total' }).click()
	await setup.getByRole('radio', { name: 'Set rounds' }).click()
	await setup.getByRole('spinbutton', { name: 'Rounds' }).fill('2')
	await setup.getByRole('button', { name: 'Save' }).click()
	await expect(setup).toBeHidden()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hand and Foot')

	await addPlayers(page, PLAYERS)
	await scoreRound(page, [-5, 10])
	await addPlayers(page, ['Cy'])
	await scoreRound(page, [12, 4, 3])

	await expect(winnerBanner(page)).toContainText('Cy wins!')
	expect(await totals(page, ['Ben', 'Cy'])).toEqual({ Ben: 14, Cy: 3 })
	await expect(standings(page).getByRole('listitem')).toHaveText([/Cy/, /Ann/, /Ben/])

	// The landing page lists it under its own name.
	await open(page, '/wild-card')
	await expect(page.getByRole('region', { name: 'Saved games' })).toContainText('Hand and Foot')
})

test('an open-ended game ends when the players call it, and can pick back up', async ({ page }) => {
	await open(page, '/wild-card')
	await page.getByRole('button', { name: 'Start a game' }).click()
	await addPlayers(page, PLAYERS)
	await scoreRound(page, [3, 8])
	await scoreRound(page, [null, 1])
	await expect(winnerBanner(page)).toHaveCount(0)

	await page.getByRole('button', { name: 'End game' }).click()
	await expect(winnerBanner(page)).toContainText('Ben wins!')
	await page.getByRole('button', { name: /Keep playing/ }).click()
	await expect(winnerBanner(page)).toHaveCount(0)
	await expect(page.getByRole('button', { name: 'Score round 3' })).toBeVisible()
})
