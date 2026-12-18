import { expect, test } from '@playwright/test'
import { open } from './helpers'

const html = (page: import('@playwright/test').Page) => page.locator('html')
const barColor = (page: import('@playwright/test').Page) =>
	page.locator('meta[name="theme-color"]').getAttribute('content')

test.describe('on a device set to dark', () => {
	test.use({ colorScheme: 'dark' })

	test('pages start dark, and a picked look sticks across reloads', async ({ page }) => {
		await open(page, '/')
		await expect(html(page)).toHaveClass(/\bdark\b/)
		expect(await barColor(page)).toBe('#1f1d33')

		const theme = page.getByRole('radiogroup', { name: 'Theme' })
		await expect(theme.getByRole('radio', { name: 'System' })).toHaveAttribute(
			'aria-checked',
			'true',
		)
		await theme.getByRole('radio', { name: 'Light' }).click()
		await expect(html(page)).not.toHaveClass(/\bdark\b/)
		expect(await barColor(page)).toBe('#fff4d6')

		// The head script applies it before the app loads, on every page.
		await page.route('**/*.js', (route) => route.abort())
		await page.goto('/nertz')
		await expect(html(page)).not.toHaveClass(/\bdark\b/)
		await page.unroute('**/*.js')

		await open(page, '/nertz')
		await page.getByRole('radio', { name: 'System' }).click()
		await expect(html(page)).toHaveClass(/\bdark\b/)
	})
})

test('picking Dark on a light device', async ({ page }) => {
	await open(page, '/about')
	await expect(html(page)).not.toHaveClass(/\bdark\b/)
	await page.getByRole('radio', { name: 'Dark' }).click()
	await expect(html(page)).toHaveClass(/\bdark\b/)
	await page.reload()
	await expect(html(page)).toHaveClass(/\bdark\b/)
})
