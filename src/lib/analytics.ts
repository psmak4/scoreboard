import type { PostHog } from 'posthog-js/dist/module.slim'
import { SITE_URL } from '@/lib/seo'

/**
 * Anonymous usage counts, sent to PostHog: which pages get opened, which games
 * get started and finished, and how often people play again, share, install
 * the app or use it offline. Never player names, scores or anything typed in.
 *
 * Cookieless: PostHog keeps its ids in memory only, so nothing ties one visit
 * to the next and no consent banner is needed. Only the live site counts;
 * local builds, deploy previews and tests send nothing.
 *
 * PostHog's library loads on its own once the page is idle, so it never slows
 * the first paint. Events from before then wait in memory. Events from while
 * the device is offline wait in localStorage and go out on reconnect, stamped
 * with when they happened.
 *
 * Update the Privacy & terms page (routes/privacy.tsx) along with any change
 * to what gets sent.
 */

/** PostHog's public project key: it can only send events, never read them. */
export const POSTHOG_KEY = 'phc_AZhonkB8UfR9WCevhQBCJLvgwrRUkcRcCHuuvRFxRNNe'
export const POSTHOG_HOST = 'https://us.i.posthog.com'

/** Offline events waiting to be sent. */
export const QUEUE_KEY = 'scoreboard-analytics-queue'
/** A long offline stretch keeps only the newest events. */
export const MAX_QUEUED = 200

/** Every event and what it carries. Keep these free of names, scores and free text. */
export type EventProps = {
	$pageview: Record<string, never>
	/** `game` is the game's path without the slash, like "nertz" or "five-crowns". */
	game_started: { game: string; players?: number }
	game_finished: { game: string; players?: number; minutes: number }
	play_again: { game: string }
	result_shared: { game: string; method: 'share_sheet' | 'copy' | 'save_image' }
	app_installed: Record<string, never>
	contact_sent: { topic: string }
	/** Once per visit: the app opened, or lost its connection, while offline. */
	offline_use: Record<string, never>
}
export type EventName = keyof EventProps

type Properties = Record<string, unknown>
export type QueuedEvent = { event: EventName; properties: Properties; timestamp: number }

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

/**
 * A page's path with saved game ids swapped for ":id", so every saved Nertz
 * game counts as one page, "/nertz/:id".
 */
export const cleanPath = (pathname: string) => pathname.replace(UUID, ':id')

/**
 * A URL with nothing after the path. History filters (`?player=`) can hold a
 * player's name, so the query and hash never leave the device.
 */
export const cleanUrl = (url: string) => {
	try {
		const { origin, pathname } = new URL(url)
		return origin + cleanPath(pathname)
	} catch {
		return undefined
	}
}

/** Where a visit came from, as a site only ("https://www.google.com"). */
export const cleanReferrer = (referrer: string) => {
	try {
		return new URL(referrer).origin
	} catch {
		return undefined
	}
}

const URL_PROPS = ['$current_url', '$prev_pageview_url']
const REFERRER_PROPS = ['$referrer', '$initial_referrer', '$session_entry_referrer']
const PATH_PROPS = ['$pathname', '$prev_pageview_pathname', '$session_entry_pathname']
const DROP_PROPS = ['$session_entry_url', '$initial_current_url', '$session_entry_query']

/** Scrubs whatever PostHog adds on its own the same way as our own properties. */
export const scrubProperties = (properties: Properties): Properties => {
	const out: Properties = { ...properties }
	for (const key of URL_PROPS)
		if (typeof out[key] === 'string') out[key] = cleanUrl(out[key] as string)
	for (const key of REFERRER_PROPS)
		if (typeof out[key] === 'string' && out[key] !== '$direct')
			out[key] = cleanReferrer(out[key] as string)
	for (const key of PATH_PROPS)
		if (typeof out[key] === 'string') out[key] = cleanPath(out[key] as string)
	for (const key of DROP_PROPS) delete out[key]
	for (const key of Object.keys(out)) if (key.startsWith('$set')) delete out[key]
	return out
}

/** Adds an event to a stored queue, keeping the newest `MAX_QUEUED`. */
export const appendToQueue = (queue: QueuedEvent[], item: QueuedEvent) =>
	[...queue, item].slice(-MAX_QUEUED)

export const parseQueue = (raw: string | null): QueuedEvent[] => {
	if (!raw) return []
	try {
		const parsed: unknown = JSON.parse(raw)
		return Array.isArray(parsed)
			? parsed.filter(
					(item): item is QueuedEvent =>
						typeof item?.event === 'string' &&
						typeof item?.timestamp === 'number' &&
						typeof item?.properties === 'object',
				)
			: []
	} catch {
		return []
	}
}

/** Only the live site, in a real browser (automated ones, like the tests', send nothing). */
export const shouldRun = ({
	prod = import.meta.env.PROD,
	hostname = typeof location === 'undefined' ? '' : location.hostname,
	webdriver = typeof navigator === 'undefined' ? true : navigator.webdriver,
}: { prod?: boolean; hostname?: string; webdriver?: boolean } = {}) =>
	prod && !webdriver && hostname === new URL(SITE_URL).hostname

let enabled = false
let client: PostHog | null = null
let loading = false
let notedOffline = false
/** Events from before PostHog has loaded, while online. */
const pending: QueuedEvent[] = []

const readQueue = () => {
	try {
		return parseQueue(localStorage.getItem(QUEUE_KEY))
	} catch {
		return []
	}
}

const writeQueue = (queue: QueuedEvent[]) => {
	try {
		if (queue.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
		else localStorage.removeItem(QUEUE_KEY)
	} catch {
		// Storage is full or off: the event is lost, which is fine.
	}
}

const installed = () =>
	window.matchMedia?.('(display-mode: standalone)').matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true

/** What every event says about where and how it happened. */
const context = (): Properties => ({
	$current_url: cleanUrl(location.href),
	$pathname: cleanPath(location.pathname),
	display_mode: installed() ? 'installed' : 'browser',
	offline: !navigator.onLine,
})

const send = (item: QueuedEvent) =>
	client?.capture(item.event, item.properties, { timestamp: new Date(item.timestamp) })

const flush = () => {
	if (!enabled) return
	if (!navigator.onLine || !client) {
		// Offline: keep what's waiting in memory somewhere that survives closing the app.
		if (!navigator.onLine && pending.length)
			writeQueue(pending.splice(0).reduce(appendToQueue, readQueue()))
		if (navigator.onLine) void load()
		return
	}
	const queued = readQueue()
	if (queued.length) writeQueue([])
	for (const item of [...queued, ...pending.splice(0)]) send(item)
}

/** Records one event. Does nothing off the live site. */
export const track = <E extends EventName>(
	event: E,
	...[props]: EventProps[E] extends Record<string, never> ? [] : [EventProps[E]]
) => {
	if (!enabled) return
	const item: QueuedEvent = {
		event,
		properties: { ...context(), ...props },
		timestamp: Date.now(),
	}
	if (!navigator.onLine) writeQueue(appendToQueue(readQueue(), item))
	else if (client) send(item)
	else pending.push(item)
}

const noteOffline = () => {
	if (notedOffline) return
	notedOffline = true
	track('offline_use')
}

const load = async () => {
	if (client || loading) return
	loading = true
	try {
		// The slim build: just events, without replay, surveys, autocapture and the rest.
		const { default: posthog } = await import('posthog-js/dist/module.slim')
		posthog.init(POSTHOG_KEY, {
			api_host: POSTHOG_HOST,
			defaults: '2026-08-30',
			// Nothing in cookies or storage: a fresh anonymous id every visit.
			persistence: 'memory',
			person_profiles: 'identified_only',
			// Only the events this file sends.
			capture_pageview: false,
			capture_pageleave: false,
			autocapture: false,
			rageclick: false,
			capture_dead_clicks: false,
			capture_heatmaps: false,
			capture_exceptions: false,
			capture_performance: false,
			disable_session_recording: true,
			disable_surveys: true,
			disable_product_tours: true,
			disable_conversations: true,
			disable_web_experiments: true,
			// No feature flags or remote settings, and no scripts from PostHog's servers.
			advanced_disable_flags: true,
			disable_external_dependency_loading: true,
			mask_personal_data_properties: true,
			before_send: (event) =>
				event ? { ...event, properties: scrubProperties(event.properties ?? {}) } : null,
		})
		client = posthog
		flush()
	} catch {
		// Couldn't load (say, offline before the app was cached): try again on reconnect.
	} finally {
		loading = false
	}
}

/** Starts analytics on the live site; main.tsx calls it once. */
export const startAnalytics = () => {
	if (!shouldRun()) return
	enabled = true
	if (!navigator.onLine) noteOffline()
	window.addEventListener('offline', noteOffline)
	window.addEventListener('online', flush)
	window.addEventListener('appinstalled', () => track('app_installed'))
	const whenIdle = () =>
		'requestIdleCallback' in window
			? requestIdleCallback(() => void load(), { timeout: 4000 })
			: setTimeout(() => void load(), 1500)
	if (document.readyState === 'complete') whenIdle()
	else window.addEventListener('load', whenIdle, { once: true })
}

/** The game a storage key belongs to: "scoreboard-five-crowns-games" is "five-crowns". */
export const gameFromStorageKey = (name: string) => name.replace(/^scoreboard-|-games$/g, '')

/** The game a landing page path belongs to: "/five-crowns" is "five-crowns". */
export const gameFromPath = (path: string) => path.replace(/^\//, '')
