import {
	BookOpenCheckIcon,
	DownloadIcon,
	EllipsisVerticalIcon,
	GiftIcon,
	MonitorDownIcon,
	ShareIcon,
	SmartphoneIcon,
	UserRoundXIcon,
	WifiOffIcon,
	type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AboutHeroArt } from '@/components/about/art'
import PageHero from '@/components/about/page-hero'
import GameTile from '@/components/game-tile'
import { Button, buttonVariants } from '@/components/ui/button'
import { GAME_CATEGORIES, GAMES } from '@/lib/games'
import { promptInstall, useInstallState } from '@/lib/install-prompt'
import { SUGGEST_GAME_PATH } from '@/lib/contact'
import { cn } from '@/lib/utils'

type Feature = { Icon: LucideIcon; color: string; title: string; body: ReactNode }

const FEATURES: Feature[] = [
	{
		Icon: GiftIcon,
		color: 'var(--tomato)',
		title: 'Free, for real',
		body: 'No ads, no paywall, no “premium” scores. Every game, all of it.',
	},
	{
		Icon: UserRoundXIcon,
		color: 'var(--sky)',
		title: 'No account',
		body: 'Open it and start scoring. Nothing to sign up for, no password to forget.',
	},
	{
		Icon: WifiOffIcon,
		color: 'var(--mint)',
		title: 'Works offline',
		body: 'Once it’s loaded, every game works with no signal. Cabins and basements welcome.',
	},
	{
		Icon: SmartphoneIcon,
		color: 'var(--grape)',
		title: 'Stays on your device',
		body: (
			<>
				Scores and players are saved in this browser, not on a server.{' '}
				<Link to="/privacy" className="underline underline-offset-4">
					Privacy & terms
				</Link>
			</>
		),
	},
	{
		Icon: DownloadIcon,
		color: 'var(--tangerine)',
		title: 'Install it',
		body: 'Add it to your home screen and it opens full screen, like any other app.',
	},
	{
		Icon: BookOpenCheckIcon,
		color: 'var(--bubblegum)',
		title: 'Knows the rules',
		body: 'Standard rules out of the box, with house-rule options where tables disagree.',
	},
]

const FeatureTile = ({ Icon, color, title, body }: Feature) => (
	<li className="pop flex gap-3 rounded-3xl bg-white p-4">
		<span
			aria-hidden="true"
			className="grid size-12 shrink-0 -rotate-6 place-items-center rounded-xl border-3 border-ink"
			style={{ background: color }}
		>
			<Icon className="size-6" strokeWidth={2.5} />
		</span>
		<div className="min-w-0">
			<h3 className="text-xl leading-tight">{title}</h3>
			<p className="mt-1 font-bold text-muted-foreground">{body}</p>
		</div>
	</li>
)

type Platform = { Icon: LucideIcon; name: string; steps: ReactNode[] }

const PLATFORMS: Platform[] = [
	{
		Icon: ShareIcon,
		name: 'iPhone & iPad',
		steps: [
			'Open Scoreboard in Safari.',
			<>
				Tap <strong>Share</strong>, the square with an arrow. On newer iPhones it’s under
				the <strong>⋯</strong> button.
			</>,
			<>
				Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
			</>,
		],
	},
	{
		Icon: EllipsisVerticalIcon,
		name: 'Android',
		steps: [
			'Open Scoreboard in Chrome.',
			<>
				Tap the <strong>⋮</strong> menu.
			</>,
			<>
				Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
			</>,
		],
	},
	{
		Icon: MonitorDownIcon,
		name: 'Computer',
		steps: [
			'Open Scoreboard in Chrome or Edge.',
			<>
				Click the <strong>install</strong> icon at the right end of the address bar.
			</>,
			<>
				Click <strong>Install</strong>.
			</>,
		],
	},
]

/** The browser's own install prompt, when it offers one (Chrome, Edge, Samsung Internet). */
const InstallNow = () => {
	const state = useInstallState()
	if (state === 'installed') {
		return (
			<p className="rounded-2xl border-3 border-ink bg-mint px-4 py-3 font-extrabold">
				You’re already using the installed app. Nice.
			</p>
		)
	}
	if (state !== 'ready') return null
	return (
		<div className="flex flex-wrap items-center gap-3">
			<Button size="lg" onClick={() => void promptInstall()}>
				<DownloadIcon strokeWidth={3} aria-hidden="true" />
				Install Scoreboard
			</Button>
			<span className="font-bold text-muted-foreground">
				Your browser can do it in one tap.
			</span>
		</div>
	)
}

const InstallSection = () => (
	<section
		id="install"
		aria-labelledby="install-heading"
		className="pop scroll-mt-6 space-y-5 rounded-3xl bg-white p-5 sm:p-6"
	>
		<div>
			<h2 id="install-heading" className="text-3xl">
				Put it on your home screen
			</h2>
			<p className="mt-1 font-bold text-muted-foreground">
				It opens full screen and works with no signal. No app store needed.
			</p>
		</div>
		<InstallNow />
		<ol className="grid gap-4 sm:grid-cols-3">
			{PLATFORMS.map(({ Icon, name, steps }) => (
				<li key={name} className="rounded-2xl border-3 border-ink bg-butter p-4">
					<h3 className="flex items-center gap-2 text-xl">
						<Icon className="size-5" strokeWidth={3} aria-hidden="true" />
						{name}
					</h3>
					<ol className="mt-3 space-y-2">
						{steps.map((step, i) => (
							<li key={i} className="flex gap-2.5 font-bold">
								<span
									aria-hidden="true"
									className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun text-sm font-black"
								>
									{i + 1}
								</span>
								<span>{step}</span>
							</li>
						))}
					</ol>
				</li>
			))}
		</ol>
	</section>
)

const AboutPage = () => (
	<div className="space-y-10">
		<PageHero
			title="About Scoreboard"
			tagline="Score pads go missing. Envelopes get recycled. Game night deserves better."
			facts={['Free', 'No sign-up', 'Works offline']}
			color="var(--sun)"
			Art={AboutHeroArt}
		/>

		<section
			aria-labelledby="story-heading"
			className="pop space-y-3 rounded-3xl bg-white p-5 sm:p-6"
		>
			<h2 id="story-heading" className="text-3xl">
				Why it exists
			</h2>
			<p className="text-lg font-bold">
				Every game night hits the same moment. Someone asks “what’s the score?” and everyone
				turns to the back of an envelope covered in tally marks, half of them crossed out.
			</p>
			<p className="text-lg font-bold">
				Scoreboard is the score keeper for that table. Pick the game, add the players and
				punch in each round. It does the math, knows when someone has won, and keeps every
				game, so the next “who’s really the champ?” argument comes with receipts.
			</p>
		</section>

		<section aria-labelledby="different-heading" className="space-y-4">
			<h2 id="different-heading" className="text-3xl">
				What makes it different
			</h2>
			<ul className="grid gap-4 sm:grid-cols-2">
				{FEATURES.map((feature) => (
					<FeatureTile key={feature.title} {...feature} />
				))}
			</ul>
		</section>

		<section aria-labelledby="games-heading" className="space-y-4">
			<div>
				<h2 id="games-heading" className="text-3xl">
					{GAMES.filter((game) => game.category !== 'other').length} games and counting
				</h2>
				<p className="mt-1 font-bold text-muted-foreground">
					Each one scored its own way, with the house rules people actually play by.
				</p>
			</div>
			{GAME_CATEGORIES.map((category) => {
				const games = GAMES.filter((game) => game.category === category.id)
				if (games.length === 0) return null
				return (
					<div key={category.id} className="space-y-3">
						<h3 className="text-xl">{category.label}</h3>
						<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
							{games.map((game) => (
								<li key={game.path} className="grid">
									<GameTile game={game} />
								</li>
							))}
						</ul>
					</div>
				)
			})}
		</section>

		<InstallSection />

		<div className="grid gap-4 sm:grid-cols-2">
			<section
				aria-labelledby="suggest-heading"
				className="pop flex flex-col gap-3 rounded-3xl bg-tangerine p-5 sm:p-6"
			>
				<h2 id="suggest-heading" className="text-3xl">
					Missing your game?
				</h2>
				<p className="font-bold">
					Tell us what you play and how it’s scored, and we’ll look at adding it. Until
					then, the{' '}
					<Link to="/wild-card" className="underline underline-offset-4">
						Wild Card score pad
					</Link>{' '}
					scores anything.
				</p>
				<Link
					to={SUGGEST_GAME_PATH}
					className={cn(buttonVariants({ variant: 'outline' }), 'mt-auto self-start')}
				>
					Suggest a game
				</Link>
			</section>
			<section
				aria-labelledby="data-heading"
				className="pop flex flex-col gap-3 rounded-3xl bg-white p-5 sm:p-6"
			>
				<h2 id="data-heading" className="text-3xl">
					Your scores are yours
				</h2>
				<p className="font-bold">
					Your games are never sent anywhere. Clear your browser’s data and they go with
					it, so think of this device as the score pad.
				</p>
				<Link
					to="/privacy"
					className={cn(buttonVariants({ variant: 'outline' }), 'mt-auto self-start')}
				>
					Read privacy & terms
				</Link>
			</section>
		</div>

		<p className="text-center font-bold text-muted-foreground">
			Found a bug or have an idea?{' '}
			<Link to="/contact?topic=bug" className="text-foreground underline underline-offset-4">
				Let us know
			</Link>
			.
		</p>
	</div>
)

export default AboutPage
