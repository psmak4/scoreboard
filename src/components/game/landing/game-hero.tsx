import type { GameAbout } from '@/lib/games'

type Props = {
	name: string
	color: string
	about: GameAbout
}

/** The big banner at the top of a game's landing page, in the game's color. */
const GameHero = ({ name, color, about }: Props) => {
	const { HeroArt } = about

	return (
		<header
			className="pop relative overflow-hidden rounded-3xl p-6 shadow-[6px_6px_0_var(--ink)] sm:p-8"
			style={{ background: color }}
		>
			<div className="grid items-center gap-2 sm:grid-cols-[1fr_auto] sm:gap-6">
				<div className="min-w-0">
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
					<h1 className="mt-3 text-6xl leading-none sm:text-7xl">
						{name}
						{about.headingSuffix && (
							<>
								{' '}
								<span className="mt-1 block text-2xl sm:text-3xl">
									{about.headingSuffix}
								</span>
							</>
						)}
					</h1>
					<p className="mt-3 max-w-md text-xl leading-snug font-extrabold">
						{about.tagline}
					</p>
				</div>
				<HeroArt className="w-48 justify-self-center sm:w-72" />
			</div>
		</header>
	)
}

export default GameHero
