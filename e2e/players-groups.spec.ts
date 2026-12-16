import { expect, test } from '@playwright/test'
import { dialog, open, readStore, standings } from './helpers'

test('create players and a group, then start a game with that group', async ({ page }) => {
	await open(page, '/players')
	await expect(page.getByRole('heading', { name: "Nobody's saved yet" })).toBeVisible()

	for (const name of ['Ann', 'Ben', 'Cy']) {
		await page.getByRole('button', { name: 'Add player' }).first().click()
		const box = dialog(page)
		await box.getByLabel('Name').fill(name)
		await box.getByRole('button', { name: 'Add player' }).click()
		await expect(box).toBeHidden()
	}
	const yourPlayers = page.getByRole('region', { name: 'Your players' })
	await expect(yourPlayers.getByRole('listitem')).toHaveText([/Ann/, /Ben/, /Cy/])

	await page.getByRole('button', { name: 'New group' }).click()
	const groupBox = dialog(page)
	await groupBox.getByLabel('Group name').fill('Friday night')
	for (const name of ['Ann', 'Ben', 'Cy']) {
		await groupBox.getByRole('button', { name }).click()
	}
	await groupBox.getByRole('button', { name: 'Make group' }).click()
	await expect(groupBox).toBeHidden()
	const groups = page.getByRole('region', { name: 'Groups' })
	await expect(groups).toContainText('Friday night')
	await expect(groups).toContainText('Ann, Ben, Cy')

	// Start Nertz with the group, leaving Cy out tonight.
	await open(page, '/nertz')
	await page.getByRole('button', { name: 'Start with a group' }).click()
	const startBox = dialog(page)
	await expect(startBox.getByRole('heading', { name: 'Friday night' })).toBeVisible()
	await startBox.getByRole('button', { name: /Cy/ }).click()
	await expect(startBox.getByRole('button', { name: /Cy/ })).toContainText('Not here')
	await startBox.getByRole('button', { name: 'Start with 2 players' }).click()

	await expect(page).toHaveURL(/\/nertz\/[0-9a-f-]{36}$/)
	await expect(standings(page).getByRole('listitem')).toHaveCount(2)
	await expect(standings(page)).toContainText('Ann')
	await expect(standings(page)).toContainText('Ben')
	await expect(standings(page)).not.toContainText('Cy')

	// The seats are linked to the saved players, not just copies of their names.
	const roster = await readStore(page, 'scoreboard-roster')
	const profiles = roster.state.players.value as [string, { id: string; name: string }][]
	const idFor = (name: string) => profiles.find(([, p]) => p.name === name)?.[1].id
	const nertz = await readStore(page, 'scoreboard-nertz-games')
	const [[, game]] = nertz.state.games.value as [string, { players: { profileId: string }[] }][]
	expect(game.players.map((p) => p.profileId)).toEqual([idFor('Ann'), idFor('Ben')])
})
