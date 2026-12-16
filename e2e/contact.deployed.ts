import { expect, test } from '@playwright/test'
import { open } from './helpers'

/*
 * Sends a real message through the Contact page of a deployed site and checks
 * that Netlify Forms received it. Skipped unless E2E_DEPLOY_URL is set:
 *
 *   E2E_DEPLOY_URL=https://deploy-preview-44--the-scoreboard-app.netlify.app \
 *   NETLIFY_AUTH_TOKEN=... NETLIFY_SITE_ID=... \
 *   pnpm test:e2e:deployed
 *
 * With NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID it also finds the submission
 * through the Netlify API and deletes it afterwards, so test runs don't pile up
 * in the inbox. Without them it only checks that Netlify accepted the POST.
 */

const DEPLOY_URL = process.env.E2E_DEPLOY_URL
const TOKEN = process.env.NETLIFY_AUTH_TOKEN
const SITE_ID = process.env.NETLIFY_SITE_ID

test.skip(!DEPLOY_URL, 'Set E2E_DEPLOY_URL to a deployed site to run this')

type Submission = { id: string; data: Record<string, string>; created_at: string }

const netlify = (path: string, init?: RequestInit) =>
	fetch(`https://api.netlify.com/api/v1${path}`, {
		...init,
		headers: { Authorization: `Bearer ${TOKEN}`, ...init?.headers },
	})

test('a message sent from the Contact page reaches Netlify Forms', async ({ page }) => {
	test.setTimeout(90_000)
	const marker = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

	await open(page, '/contact?topic=question')
	const post = page.waitForResponse(
		(res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/',
	)
	await page.getByLabel('Your question').fill(`Automated end-to-end test (${marker}).`)
	await page.getByRole('button', { name: 'Send', exact: true }).click()

	const response = await post
	expect(response.status()).toBe(200)
	await expect(page.getByRole('heading', { name: 'Got it, thanks!' })).toBeVisible()

	if (!TOKEN || !SITE_ID) {
		test.info().annotations.push({
			type: 'note',
			description: 'Set NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID to confirm the submission.',
		})
		return
	}

	// Submissions take a moment to show up.
	let found: Submission | undefined
	await expect
		.poll(
			async () => {
				const res = await netlify(`/sites/${SITE_ID}/submissions?per_page=20`)
				expect(res.ok).toBe(true)
				const submissions = (await res.json()) as Submission[]
				found = submissions.find((s) => s.data?.message?.includes(marker))
				return !!found
			},
			{ timeout: 60_000, intervals: [2_000, 5_000] },
		)
		.toBe(true)

	expect(found!.data).toMatchObject({ topic: 'Ask a question', email: '' })
	await netlify(`/submissions/${found!.id}`, { method: 'DELETE' })
})
