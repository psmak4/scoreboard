import { ArrowLeftIcon, PrinterIcon } from 'lucide-react'
import { Link } from 'react-router'
import { RuleList } from '@/components/game/landing/rules-card'
import { buttonVariants } from '@/components/ui/button'
import type { GameEntry } from '@/lib/games'
import {
	HOW_TO_PLAY_INDEX_PATH,
	howToPlayPath,
	type HowToPlay,
	type RulesSection,
} from '@/lib/how-to-play'
import { scoreSheetPath } from '@/lib/score-sheet'
import { GAMES } from '@/lib/games'

const linkClass =
	'rounded font-extrabold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60'

const Section = ({ section, color }: { section: RulesSection; color: string }) => (
	<section
		id={section.id}
		className="pop scroll-mt-4 space-y-3 rounded-3xl bg-card p-5 sm:p-6"
		aria-labelledby={`${section.id}-heading`}
	>
		<h2 id={`${section.id}-heading`} className="text-3xl">
			{section.title}
		</h2>
		{section.paragraphs?.map((paragraph) => (
			<p key={paragraph} className="text-lg leading-relaxed font-semibold">
				{paragraph}
			</p>
		))}
		{section.steps && (
			<ol className="space-y-2.5">
				{section.steps.map((step, i) => (
					<li key={step} className="flex gap-3 font-bold">
						<span
							aria-hidden="true"
							className="grid size-7 shrink-0 place-items-center rounded-lg border-2 border-ink font-heading text-base text-ink"
							style={{ background: color }}
						>
							{i + 1}
						</span>
						<span className="pt-0.5">{step}</span>
					</li>
				))}
			</ol>
		)}
		{section.bullets && <RuleList rules={section.bullets} dot={color} />}
		{section.table && (
			<div className="overflow-hidden rounded-xl border-3 border-ink">
				<table className="w-full text-left font-bold">
					<thead style={{ background: color }} className="text-ink">
						<tr>
							{section.table.columns.map((column) => (
								<th
									key={column}
									scope="col"
									className="px-3 py-2 font-heading font-normal tracking-wide"
								>
									{column}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{section.table.rows.map(([label, value]) => (
							<tr key={label} className="border-t-2 border-foreground/15">
								<th scope="row" className="px-3 py-2 font-bold">
									{label}
								</th>
								<td className="px-3 py-2 font-extrabold">{value}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		)}
		{section.notes?.map((note) => (
			<p key={note} className="text-lg leading-relaxed font-semibold">
				{note}
			</p>
		))}
	</section>
)

/**
 * A game's full rules at /<game>/how-to-play: setup, a turn, scoring, winning,
 * variations and common questions, then how this app keeps score for it and
 * a way in to start a game.
 */
const HowToPlayPage = ({ game, rules }: { game: GameEntry; rules: HowToPlay }) => {
	const { name, color, path, about } = game
	const HeroArt = about?.HeroArt ?? game.Art
	const others = GAMES.filter((other) => other.howToPlay && other.path !== path)

	return (
		<div className="space-y-6">
			<Link
				to={path}
				className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60"
			>
				<ArrowLeftIcon className="size-4" strokeWidth={3} />
				{name} score keeper
			</Link>

			<header
				className="pop relative overflow-hidden rounded-3xl p-6 shadow-[6px_6px_0_var(--ink)] sm:p-8"
				style={{ background: color }}
			>
				<div className="grid items-center gap-2 sm:grid-cols-[1fr_auto] sm:gap-6">
					<div className="min-w-0">
						{about && (
							<ul className="flex flex-wrap gap-2" aria-label="At a glance">
								{about.facts.map((fact) => (
									<li
										key={fact}
										className="rounded-full border-2 border-ink bg-card px-3 py-0.5 text-sm font-extrabold"
									>
										{fact}
									</li>
								))}
							</ul>
						)}
						<h1 className="mt-3 text-5xl leading-none sm:text-6xl">
							How to play {name}
						</h1>
						<p className="mt-3 max-w-xl text-lg leading-snug font-extrabold">
							{rules.intro}
						</p>
					</div>
					<HeroArt className="w-44 justify-self-center sm:w-64" />
				</div>
			</header>

			<nav aria-label="On this page" className="pop-sm rounded-2xl bg-card p-4">
				<h2 className="text-lg">On this page</h2>
				<ul className="mt-2 flex flex-wrap gap-2">
					{[
						...rules.sections,
						{ id: 'questions', title: 'Common questions' },
						{ id: 'keep-score', title: 'Keeping score here' },
					].map((section) => (
						<li key={section.id}>
							<a
								href={`#${section.id}`}
								className="inline-block rounded-full border-2 border-ink bg-background px-3 py-0.5 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
							>
								{section.title}
							</a>
						</li>
					))}
				</ul>
			</nav>

			{rules.sections.map((section) => (
				<Section key={section.id} section={section} color={color} />
			))}

			<section
				id="questions"
				className="pop scroll-mt-4 space-y-4 rounded-3xl bg-card p-5 sm:p-6"
				aria-labelledby="questions-heading"
			>
				<h2 id="questions-heading" className="text-3xl">
					Common questions
				</h2>
				<dl className="space-y-4">
					{rules.faq.map(({ question, answer }) => (
						<div key={question}>
							<dt className="font-heading text-xl tracking-wide">{question}</dt>
							<dd className="mt-1 text-lg leading-relaxed font-semibold">{answer}</dd>
						</div>
					))}
				</dl>
			</section>

			<section
				id="keep-score"
				className="pop scroll-mt-4 space-y-4 rounded-3xl bg-sun p-5 text-ink sm:p-6"
				aria-labelledby="keep-score-heading"
			>
				<h2 id="keep-score-heading" className="text-3xl">
					Keeping score here
				</h2>
				<p className="text-lg font-bold">
					Skip the pencil: Scoreboard keeps score for {name} on your phone, adds it all up
					and crowns the winner. Free, offline, nothing to sign up for.
				</p>
				{about && <RuleList rules={about.houseRules} dot={color} />}
				<div className="flex flex-wrap gap-3">
					<Link to={path} className={buttonVariants({ size: 'lg' })}>
						Keep score for {name}
					</Link>
					{game.scoreSheet && (
						<Link
							to={scoreSheetPath(path)}
							className={buttonVariants({ size: 'lg', variant: 'outline' })}
						>
							<PrinterIcon strokeWidth={2.5} />
							Print a score sheet
						</Link>
					)}
				</div>
			</section>

			{others.length > 0 && (
				<nav aria-label="More rules" className="space-y-3">
					<h2 className="text-2xl">More how-to-play guides</h2>
					<ul className="flex flex-wrap gap-x-4 gap-y-2">
						{others.map((other) => (
							<li key={other.path}>
								<Link to={howToPlayPath(other.path)} className={linkClass}>
									{other.name}
								</Link>
							</li>
						))}
						<li>
							<Link to={HOW_TO_PLAY_INDEX_PATH} className={linkClass}>
								All guides
							</Link>
						</li>
					</ul>
				</nav>
			)}
		</div>
	)
}

export default HowToPlayPage
