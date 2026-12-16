import { expect, test, type Page, type Request } from '@playwright/test'
import { open } from './helpers'

/*
 * Netlify Forms only takes submissions on a deployed Netlify site, so these
 * tests check everything up to the network: the request the page sends, the
 * honeypot, and what happens offline or on an error. The POST is caught here
 * and answered the way Netlify answers it. contact.deployed.ts sends a real
 * one to a deployed site and checks Netlify got it.
 */

// Without a service worker, every request the page makes reaches page.route().
test.use({ serviceWorkers: 'block' })

const fillForm = async (page: Page) => {
	await page.getByLabel('Which game?').fill('Pinochle')
	await page.getByLabel('How is it scored?').fill('Meld plus tricks, first to 1,500.')
	await page.getByLabel(/Email/).fill('player@example.com')
}

/** Catches the form POST and answers with `status`; returns what was sent. */
const catchPost = async (page: Page, status = 200) => {
	const posts: Request[] = []
	await page.route('/', async (route) => {
		if (route.request().method() !== 'POST') return route.fallback()
		posts.push(route.request())
		await route.fulfill({ status, contentType: 'text/html', body: '<p>Thank you!</p>' })
	})
	return posts
}

const sendButton = (page: Page) => page.getByRole('button', { name: 'Send', exact: true })

test('the form posts what Netlify Forms expects', async ({ page }) => {
	await open(page, '/contact')
	const posts = await catchPost(page)
	await fillForm(page)
	await sendButton(page).click()

	await expect(page.getByRole('heading', { name: 'Got it, thanks!' })).toBeVisible()
	expect(posts).toHaveLength(1)
	const [post] = posts
	expect(post.method()).toBe('POST')
	expect(new URL(post.url()).pathname).toBe('/')
	expect(await post.headerValue('content-type')).toBe('application/x-www-form-urlencoded')
	expect(Object.fromEntries(new URLSearchParams(post.postData() ?? ''))).toEqual({
		'form-name': 'contact',
		topic: 'Suggest a game',
		game: 'Pinochle',
		message: 'Meld plus tricks, first to 1,500.',
		email: 'player@example.com',
		'bot-field': '',
	})

	// "Send another" brings back an empty form.
	await page.getByRole('button', { name: 'Send another' }).click()
	await expect(page.getByLabel('How is it scored?')).toHaveValue('')
})

test('a bug report leaves the game field out', async ({ page }) => {
	await open(page, '/contact?topic=bug')
	const posts = await catchPost(page)
	await expect(page.getByLabel('Which game?')).toHaveCount(0)
	await page.getByLabel('What happened?').fill('The confetti never stops.')
	await sendButton(page).click()

	await expect(page.getByRole('heading', { name: 'Got it, thanks!' })).toBeVisible()
	const body = new URLSearchParams(posts[0].postData() ?? '')
	expect(body.get('topic')).toBe('Report a bug')
	expect(body.get('game')).toBe('')
	expect(body.get('email')).toBe('')
})

test('the honeypot is hidden from people and sent along when a bot fills it', async ({ page }) => {
	await open(page, '/contact')
	// The page's own form, not the static copy for Netlify's build bot.
	const honeypot = page.locator('form[aria-labelledby] input[name="bot-field"]')
	await expect(honeypot).toBeHidden()
	await expect(page.getByLabel('Leave this empty')).toBeHidden()

	const posts = await catchPost(page)
	await fillForm(page)
	// A bot fills every field it finds, seen or not.
	await honeypot.evaluate((input: HTMLInputElement) => {
		const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
		setValue.call(input, 'http://spam.example')
		input.dispatchEvent(new Event('input', { bubbles: true }))
	})
	await expect(honeypot).toHaveValue('http://spam.example')
	await sendButton(page).click()

	await expect(page.getByRole('heading', { name: 'Got it, thanks!' })).toBeVisible()
	// Netlify drops anything with bot-field filled in, so it has to reach Netlify as typed.
	expect(new URLSearchParams(posts[0].postData() ?? '').get('bot-field')).toBe(
		'http://spam.example',
	)
})

test('the deployed HTML has the hidden form Netlify detects at build time', async ({ request }) => {
	for (const path of ['/', '/contact']) {
		const html = await (await request.get(path)).text()
		// The prerendered Contact page has the visible form too; Netlify reads the marked one.
		const form =
			html.match(/<form name="contact" data-netlify[^>]*>[\s\S]*?<\/form>/)?.[0] ?? ''
		expect(form, `hidden contact form in ${path}`).toContain('data-netlify="true"')
		expect(form).toContain('netlify-honeypot="bot-field"')
		for (const field of ['topic', 'game', 'message', 'email', 'bot-field']) {
			expect(form).toContain(`name="${field}"`)
		}
	}
})

test('offline, the form says so and keeps the message', async ({ page, context }) => {
	await open(page, '/contact')
	const posts = await catchPost(page)
	await fillForm(page)

	await context.setOffline(true)
	await expect(page.getByRole('status').filter({ hasText: 'You’re offline.' })).toBeVisible()
	await sendButton(page).click()
	await expect(page.getByRole('status').filter({ hasText: 'Couldn’t send' })).toBeVisible()
	expect(posts).toHaveLength(0)
	await expect(page.getByLabel('How is it scored?')).toHaveValue(
		'Meld plus tricks, first to 1,500.',
	)

	await context.setOffline(false)
	await sendButton(page).click()
	await expect(page.getByRole('heading', { name: 'Got it, thanks!' })).toBeVisible()
	expect(posts).toHaveLength(1)
})

test('a server error keeps the message so it can be sent again', async ({ page }) => {
	await open(page, '/contact')
	const posts = await catchPost(page, 500)
	await fillForm(page)
	await sendButton(page).click()

	await expect(page.getByRole('alert')).toContainText('Something went wrong')
	await expect(page.getByLabel('Which game?')).toHaveValue('Pinochle')
	await expect(sendButton(page)).toBeEnabled()
	expect(posts).toHaveLength(1)
})
