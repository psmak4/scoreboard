import { gunzipSync } from 'node:zlib'
import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test'
import { addPlayers, open, scoreNertzRound, startNertzGame, winnerBanner } from './helpers'

/**
 * Analytics only run on the live site, so these tests serve the local build
 * at https://thescoreboard.games and catch everything bound for PostHog
 * before it leaves the browser. Nothing is ever really sent.
 */

const LIVE = 'https://thescoreboard.games'
const POSTHOG = /^https:\/\/us(-assets)?\.i\.posthog\.com\//
const QUEUE_KEY = 'scoreboard-analytics-queue'

type SentEvent = { event: string; properties: Record<string, unknown>; timestamp?: string }

/** The events in one request to PostHog, however it packed them. */
const eventsIn = (request: Request): SentEvent[] => {
	const body = request.postDataBuffer()
	if (!body) return []
	let text: string
	// gzip, by its magic number.
	if (body[0] === 0x1f && body[1] === 0x8b) text = gunzipSync(body).toString()
	else {
		text = body.toString()
		const data = new URLSearchParams(text).get('data')
		if (data && !text.trimStart().startsWith('{') && !text.trimStart().startsWith('['))
			text = Buffer.from(data, 'base64').toString()
	}
	const parsed = JSON.parse(text)
	const list = Array.isArray(parsed) ? parsed : (parsed.batch ?? [parsed])
	return list as SentEvent[]
}

/** Serves the build as the live site and records what would go to PostHog. */
const asLiveSite = async (page: Page, context: BrowserContext, baseURL: string) => {
	const sent: SentEvent[] = []
	const bodies: string[] = []
	await page.addInitScript(() => {
		// Automated browsers are skipped on purpose; this one stands in for a person.
		Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false })
		// Headless Chrome also names itself in the client hints brands, which PostHog
		// checks for bots too; leave them out, as Safari and Firefox do.
		Object.defineProperty(Navigator.prototype, 'userAgentData', { get: () => undefined })
	})
	await context.route(`${LIVE}/**`, async (route) => {
		const url = route.request().url().replace(LIVE, baseURL)
		await route.fulfill({ response: await route.fetch({ url }) })
	})
	await context.route(POSTHOG, async (route) => {
		const events = eventsIn(route.request())
		sent.push(...events)
		bodies.push(JSON.stringify(events))
		await route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":1}' })
	})
	return { sent, bodies }
}

const named = (sent: SentEvent[], event: string) => sent.filter((e) => e.event === event)

test.use({
	serviceWorkers: 'block',
	// PostHog drops events from user agents that look like bots, which includes
	// headless Chrome's ("HeadlessChrome"); stand in for an ordinary browser.
	userAgent:
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Safari/537.36',
})

test('the live site counts pages and games, anonymously and without cookies', async ({
	page,
	context,
	baseURL,
}) => {
	const { sent, bodies } = await asLiveSite(page, context, baseURL!)

	await open(page, `${LIVE}/`)
	await expect.poll(() => named(sent, '$pageview').length, { timeout: 15_000 }).toBe(1)
	expect(named(sent, '$pageview')[0].properties).toMatchObject({
		$current_url: `${LIVE}/`,
		$pathname: '/',
		display_mode: 'browser',
		offline: false,
	})

	await open(page, `${LIVE}/nertz`)
	await page.getByRole('button', { name: /^(Start a game|New game)$/ }).click()
	await expect(page).toHaveURL(/\/nertz\/[0-9a-f-]{36}$/)
	await addPlayers(page, ['Zelda', 'Quincy'])
	await scoreNertzRound(page, [52, 10])
	await scoreNertzRound(page, [50, 20])
	await expect(winnerBanner(page)).toContainText('Zelda wins!')
	await page.getByRole('button', { name: 'Play again' }).click()

	await expect
		.poll(() => sent.map((e) => e.event).filter((e) => !e.startsWith('$') || e === '$pageview'))
		.toEqual(
			expect.arrayContaining(['game_started', 'game_finished', 'play_again', '$pageview']),
		)
	expect(named(sent, 'game_finished')[0].properties).toMatchObject({
		game: 'nertz',
		players: 2,
		rounds: 2,
		minutes: 0,
	})
	expect(named(sent, 'round_scored').map((e) => e.properties)).toMatchObject([
		{ game: 'nertz', players: 2, round: 1, minutes: 0 },
		{ game: 'nertz', players: 2, round: 2, minutes: 0 },
	])
	expect(named(sent, 'play_again')[0].properties).toMatchObject({ game: 'nertz' })
	// Two games started: the first and the rematch.
	await expect.poll(() => named(sent, 'game_started').length).toBe(2)
	// Saved game pages all count as one.
	expect(named(sent, '$pageview').map((e) => e.properties.$pathname)).toContain('/nertz/:id')

	// Never a name, a saved game's id or a score.
	const everything = bodies.join('\n')
	expect(everything).not.toContain('Zelda')
	expect(everything).not.toContain('Quincy')
	expect(everything).not.toMatch(
		/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/,
	)

	// No cookies. One anonymous id, kept in localStorage, so a return visit counts once.
	expect(await context.cookies(LIVE)).toEqual([])
	const ids = new Set(sent.map((e) => e.properties.distinct_id))
	expect(ids.size).toBe(1)
	const stored = await page.evaluate(() => Object.keys(localStorage))
	expect(stored.some((key) => key.startsWith('ph_'))).toBe(true)

	const before = sent.length
	await open(page, `${LIVE}/about`)
	await expect.poll(() => sent.length, { timeout: 15_000 }).toBeGreaterThan(before)
	expect(sent.at(-1)!.properties.distinct_id).toBe([...ids][0])
})

test('crashes are reported, with saved game ids scrubbed', async ({ page, context, baseURL }) => {
	const { sent } = await asLiveSite(page, context, baseURL!)
	await open(page, `${LIVE}/`)
	await expect.poll(() => named(sent, '$pageview').length, { timeout: 15_000 }).toBe(1)

	await page.evaluate(() => {
		setTimeout(() => {
			throw new TypeError('No game 3f2b8c1e-9a4d-4e6f-8b21-0c5d7e9f1a2b')
		})
	})
	await expect.poll(() => named(sent, '$exception').length, { timeout: 15_000 }).toBe(1)
	const crash = named(sent, '$exception')[0]
	expect(crash.properties).toMatchObject({ source: 'uncaught', $pathname: '/' })
	const report = JSON.stringify(crash.properties.$exception_list)
	expect(report).toContain('No game :id')
	expect(report).toContain('TypeError')
	expect(report).not.toContain('3f2b8c1e')
})

test('the source map sits next to the code, so crash reports can point at our files', async ({
	page,
	request,
}) => {
	await open(page, '/')
	const src = await page.locator('script[type="module"][src]').first().getAttribute('src')
	// Without a map there, the site answers with index.html and this isn't JSON.
	const map = await (await request.get(`${src}.map`)).json()
	expect(map.mappings.length).toBeGreaterThan(0)
	expect(map.sources.some((file: string) => file.endsWith('src/main.tsx'))).toBe(true)
})

test('events from while offline wait on the device and go out on reconnect', async ({
	page,
	context,
	baseURL,
}) => {
	const { sent } = await asLiveSite(page, context, baseURL!)

	await open(page, `${LIVE}/`)
	await expect.poll(() => named(sent, '$pageview').length, { timeout: 15_000 }).toBe(1)
	await page.getByRole('link', { name: 'About', exact: true }).first().click()
	await expect.poll(() => named(sent, '$pageview').length).toBe(2)

	await context.setOffline(true)
	await page.getByRole('link', { name: 'Scoreboard home' }).click()
	await expect
		.poll(() =>
			page.evaluate(
				(key) =>
					JSON.parse(localStorage.getItem(key) ?? '[]').map((e: SentEvent) => e.event),
				QUEUE_KEY,
			),
		)
		.toEqual(['offline_use', '$pageview'])
	expect(named(sent, 'offline_use')).toHaveLength(0)

	await context.setOffline(false)
	await expect.poll(() => named(sent, 'offline_use').length, { timeout: 15_000 }).toBe(1)
	const back = named(sent, '$pageview').at(-1)!
	expect(back.properties).toMatchObject({ $pathname: '/', offline: true })
	expect(await page.evaluate((key) => localStorage.getItem(key), QUEUE_KEY)).toBeNull()
})

test('local builds and tests send nothing', async ({ page }) => {
	const toPostHog: string[] = []
	page.on('request', (request) => {
		if (POSTHOG.test(request.url())) toPostHog.push(request.url())
	})
	await startNertzGame(page)
	await page.waitForTimeout(3000)
	expect(toPostHog).toEqual([])
})
