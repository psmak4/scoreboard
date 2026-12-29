import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PrivacyHeroArt } from '@/components/about/art'
import PageHero from '@/components/about/page-hero'
import { NETLIFY_PRIVACY_URL, POLICY_UPDATED, POSTHOG_PRIVACY_URL } from '@/lib/links'

type Point = { title: string; body: ReactNode }

const External = ({ href, children }: { href: string; children: ReactNode }) => (
	<a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
		{children}
	</a>
)

const PRIVACY: Point[] = [
	{
		title: 'Your scores stay on your device',
		body: 'Games, players, groups and settings are saved in your browser’s storage on this device. They never get sent to a server, so we can’t see them, and we can’t recover them either. They don’t sync between devices, and clearing your browser’s data for this site deletes them.',
	},
	{
		title: 'The website host keeps standard logs',
		body: (
			<>
				Scoreboard is hosted on Netlify. Like any web server, Netlify’s servers may keep
				routine logs of requests (such as IP address, browser type and the page asked for)
				to run and protect the service. We don’t use them to track anyone. See{' '}
				<External href={NETLIFY_PRIVACY_URL}>Netlify’s privacy policy</External>.
			</>
		),
	},
	{
		title: 'We count visits, not people',
		body: (
			<>
				To learn which games people play and what to improve, Scoreboard sends anonymous
				usage counts to PostHog: which pages get opened, when a game (by type, like Nertz)
				is started or finished, when its first score goes in and how many rounds get played,
				how many players it had and how long it took, and when someone taps Play again,
				shares a result, prints a score sheet or scans one’s QR code, installs the app,
				sends the contact form or uses the app offline. Along with that goes what any
				website sees: browser, device type, screen size, the site you came from and a rough
				location worked out from your IP address. If the app crashes, it also sends the
				error and where in the code it happened, so we can fix it. Player names, scores and
				anything you type never go along. The counts go through our own site, which passes
				them on to PostHog, so an ad blocker may not stop them.
			</>
		),
	},
	{
		title: 'No cookies, no profile',
		body: (
			<>
				The counting uses no cookies. To tell new visitors from returning ones, it keeps a
				random id in your browser’s storage for this site. That id isn’t tied to your name,
				an account or anything else, and clearing this site’s data resets it. We don’t use
				any of this for ads, don’t sell it and don’t combine it with anything else. If you
				use the app offline, the counts wait on your device and go out when you’re back
				online. See <External href={POSTHOG_PRIVACY_URL}>PostHog’s privacy policy</External>
				.
			</>
		),
	},
	{
		title: 'If you write to us',
		body: (
			<>
				The{' '}
				<Link to="/contact" className="underline underline-offset-4">
					contact form
				</Link>{' '}
				is the one place you can send us something. It sends what you choose (the topic, the
				game’s name for a suggestion, your message and, if you add it, your email) to
				Netlify, which stores it so we can read it. We use it only to answer you and improve
				Scoreboard, never to market to you, and we don’t share it. Want it deleted? Ask
				through the same form.
			</>
		),
	},
	{
		title: 'Sharing is up to you',
		body: 'When you share a result, the picture or text goes wherever you send it from your device. Scoreboard doesn’t upload it anywhere.',
	},
	{
		title: 'If this ever changes, this page changes first',
		body: 'If Scoreboard ever collects anything new, this page will say so before it happens, with a new date at the top.',
	},
]

const TERMS: Point[] = [
	{
		title: 'Free to use, as is',
		body: 'Scoreboard is free and comes as is, with no warranty of any kind. We work hard to keep it accurate and reliable, but we can’t promise it will be free of bugs or that saved games will never be lost, since browsers can clear their storage.',
	},
	{
		title: 'You’re the referee',
		body: 'Scoreboard adds up the scores you enter, using the rules shown on each game’s page. Disputes about what actually happened at the table are yours to settle.',
	},
	{
		title: 'Play nice',
		body: 'Use Scoreboard for keeping score, and don’t try to break, overload or misuse the site.',
	},
	{
		title: 'No liability for lost scores',
		body: 'As far as the law allows, we aren’t responsible for any loss that comes from using Scoreboard, including lost games, lost data or lost bragging rights.',
	},
	{
		title: 'Game names belong to their owners',
		body: 'Names like Phase 10, Yahtzee, Uno, Skip-Bo, Rummikub and Five Crowns are trademarks of their owners. Scoreboard is an independent score keeper and isn’t affiliated with or endorsed by them.',
	},
]

const PointList = ({ points, dot }: { points: Point[]; dot: string }) => (
	<ul className="space-y-4">
		{points.map(({ title, body }) => (
			<li key={title} className="flex gap-3">
				<span
					aria-hidden="true"
					className="mt-2 size-3.5 shrink-0 rotate-45 rounded-[3px] border-2 border-ink"
					style={{ background: dot }}
				/>
				<div className="min-w-0">
					<h3 className="text-xl leading-tight">{title}</h3>
					<p className="mt-1 font-bold text-muted-foreground">{body}</p>
				</div>
			</li>
		))}
	</ul>
)

const PrivacyPage = () => (
	<div className="space-y-8">
		<PageHero
			title="Privacy & terms"
			tagline="The short version: no account, no ads, and your scores never leave your device."
			facts={['No account', 'No cookies', 'No ads']}
			color="var(--mint)"
			Art={PrivacyHeroArt}
		/>

		<p className="font-bold text-muted-foreground">
			Last updated {POLICY_UPDATED}. Written in plain English, because a score keeper
			shouldn’t need a lawyer.
		</p>

		<section
			aria-labelledby="privacy-heading"
			className="pop space-y-5 rounded-3xl bg-card p-5 sm:p-6"
		>
			<h2 id="privacy-heading" className="text-3xl">
				Privacy
			</h2>
			<PointList points={PRIVACY} dot="var(--mint)" />
		</section>

		<section
			aria-labelledby="terms-heading"
			className="pop space-y-5 rounded-3xl bg-card p-5 sm:p-6"
		>
			<h2 id="terms-heading" className="text-3xl">
				Terms of use
			</h2>
			<PointList points={TERMS} dot="var(--sun)" />
		</section>

		<section
			aria-labelledby="questions-heading"
			className="pop space-y-2 rounded-3xl bg-sky p-5 sm:p-6"
		>
			<h2 id="questions-heading" className="text-3xl">
				Questions?
			</h2>
			<p className="font-bold">
				Ask through the{' '}
				<Link to="/contact?topic=question" className="underline underline-offset-4">
					contact form
				</Link>
				, or read more{' '}
				<Link to="/about" className="underline underline-offset-4">
					about Scoreboard
				</Link>
				.
			</p>
		</section>
	</div>
)

export default PrivacyPage
