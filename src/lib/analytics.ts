import type { PostHog } from 'posthog-js/dist/module.slim'
import { ANALYTICS_PATH, SITE_URL } from '@/lib/seo'

/**
 * Anonymous usage counts, sent to PostHog: which pages get opened, which games
 * get started and finished, how many rounds they get to, and how often people
 * play again, share, install the app or use it offline. Never player names,
 * scores or anything typed in.
 *
 * Events go through our own site (ANALYTICS_PATH in seo.ts), which passes them
 * on to PostHog.
 *
 * No cookies: PostHog keeps a random anonymous id in localStorage so a
 * returning device counts as the same visitor, but it's never tied to a
 * name, an account or anything else. Crashes are reported too (with saved
 * game ids scrubbed), so bugs turn up before anyone writes in. Only the live
 * site counts; local builds, deploy previews and tests send nothing.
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
/** Where PostHog's own app lives, for links back to it. Nothing is sent here. */
export const POSTHOG_UI_HOST = 'https://us.posthog.com'

/** Offline events waiting to be sent. */
export const QUEUE_KEY = 'scoreboard-analytics-queue'
/** A long offline stretch keeps only the newest events. */
export const MAX_QUEUED = 200

/** Every event and what it carries. Keep these free of names, scores and free text. */
export type EventProps = {
	$pageview: Record<string, never>
	/** `game` is the game's path without the slash, like "nertz" or "five-crowns". */
	game_started: { game: string; players?: number }
	/**
	 * A game reached this round for the first time; `round: 1` is its first
	 * score. Only the rounds `isCountedRound` picks are sent. What a round is
	 * depends on the game: see `roundsPlayed` in its store.
	 */
	round_scored: { game: string; players?: number; round: number; minutes: number }
	game_finished: { game: string; players?: number; rounds: number; minutes: number }
	play_again: { game: string }
	result_shared: { game: string; method: 'share_sheet' | 'copy' | 'save_image' }
	app_installed: Record<string, never>
	contact_sent: { topic: string }
	/** Print tapped on a game's score sheet page. */
	score_sheet_printed: { game: string }
	/** A printed score sheet's QR code opened the game's page. */
	score_sheet_scanned: { game: string }
	/** Once per visit: the app opened, or lost its connection, while offline. */
	offline_use: Record<string, never>
}
export type EventName = keyof EventProps

/**
 * Which rounds get counted: each of the first ten, where games get dropped,
 * then every fifth, so a long game (a Cribbage board takes dozens of pegs)
 * doesn't crowd other events out of the offline queue.
 */
export const isCountedRound = (round: number) => round <= 10 || round % 5 === 0

type Properties = Record<string, unknown>
/** A crash, as plain data so it can wait in storage while offline. */
export type ErrorInfo = { name: string; message: string; stack?: string }
export type QueuedEvent = {
	event: EventName | '$exception'
	properties: Properties
	timestamp: number
	error?: ErrorInfo
}

/** At most this many crashes per visit, so one stuck loop can't flood the reports. */
export const MAX_ERRORS = 10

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

/** A crash as plain data, saved game ids scrubbed from what it says. */
export const errorInfo = (error: unknown): ErrorInfo => {
	const scrub = (text: string) => text.replace(UUID, ':id')
	if (error instanceof Error)
		return {
			name: error.name,
			message: scrub(error.message),
			...(error.stack ? { stack: scrub(error.stack) } : {}),
		}
	return { name: 'Error', message: scrub(typeof error === 'string' ? error : String(error)) }
}

/** Rebuilds an Error from `errorInfo`, for PostHog's exception parser. */
export const errorFromInfo = ({ name, message, stack }: ErrorInfo) => {
	const error = new Error(message)
	error.name = name
	if (stack) error.stack = stack
	return error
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
let errorsReported = 0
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

let exceptionsLoading: Promise<void> | null = null

/**
 * PostHog's crash reporter (it turns a stack trace into a readable report) is
 * a big file, so it only loads once there's a crash to report.
 */
const loadExceptions = (posthog: PostHog) =>
	(exceptionsLoading ??= import('posthog-js/dist/extension-bundles').then(
		({ ErrorTrackingExtensions }) => {
			// What PostHog's init does when given the extension up front.
			posthog.exceptions ??= new ErrorTrackingExtensions.exceptions(posthog)
		},
	))

const send = (item: QueuedEvent) => {
	const posthog = client
	if (!posthog) return
	if (!item.error) {
		posthog.capture(item.event, item.properties, { timestamp: new Date(item.timestamp) })
		return
	}
	const error = errorFromInfo(item.error)
	loadExceptions(posthog)
		.then(() => posthog.captureException(error, item.properties))
		.catch(() => {
			// Couldn't load the reporter; this crash goes unreported.
			exceptionsLoading = null
		})
}

const enqueue = (item: QueuedEvent) => {
	if (!navigator.onLine) writeQueue(appendToQueue(readQueue(), item))
	else if (client) send(item)
	else pending.push(item)
}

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
	enqueue({ event, properties: { ...context(), ...props }, timestamp: Date.now() })
}

/**
 * Reports a crash. Error screens call it, and so does the page for errors
 * nothing caught. Does nothing off the live site.
 */
export const trackError = (error: unknown, source: 'error_screen' | 'uncaught') => {
	if (!enabled || errorsReported >= MAX_ERRORS) return
	errorsReported++
	enqueue({
		event: '$exception',
		properties: { ...context(), source },
		timestamp: Date.now(),
		error: errorInfo(error),
	})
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
			// Our own address; Netlify passes it on to PostHog.
			api_host: SITE_URL + ANALYTICS_PATH,
			ui_host: POSTHOG_UI_HOST,
			defaults: '2026-08-30',
			// No cookies. The random anonymous id stays in localStorage, so a
			// returning device counts once; no person profiles are made.
			persistence: 'localStorage',
			person_profiles: 'identified_only',
			// Only the events this file sends.
			capture_pageview: false,
			capture_pageleave: false,
			autocapture: false,
			rageclick: false,
			capture_dead_clicks: false,
			capture_heatmaps: false,
			// Crashes go through trackError instead, so they queue offline like the rest.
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
	window.addEventListener('error', (event) => {
		// Errors loading a file (an image, say) have no `error`; only code crashes count.
		if (event.error) trackError(event.error, 'uncaught')
	})
	window.addEventListener('unhandledrejection', (event) => trackError(event.reason, 'uncaught'))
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
