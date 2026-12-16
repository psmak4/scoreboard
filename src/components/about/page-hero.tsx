import type { ComponentType, ReactNode } from 'react'

type Props = {
	title: string
	tagline: ReactNode
	facts: string[]
	color: string
	Art: ComponentType<{ className?: string }>
}

/** The banner at the top of About and Privacy & terms, styled like a game's landing page hero. */
const PageHero = ({ title, tagline, facts, color, Art }: Props) => (
	<header
		className="pop relative overflow-hidden rounded-3xl p-6 shadow-[6px_6px_0_var(--ink)] sm:p-8"
		style={{ background: color }}
	>
		<div className="grid items-center gap-4 sm:grid-cols-[1fr_auto] sm:gap-6">
			<div className="min-w-0">
				<ul className="flex flex-wrap gap-2" aria-label="At a glance">
					{facts.map((fact) => (
						<li
							key={fact}
							className="rounded-full border-2 border-ink bg-white px-3 py-0.5 text-sm font-extrabold"
						>
							{fact}
						</li>
					))}
				</ul>
				<h1 className="mt-3 text-5xl leading-none sm:text-6xl">{title}</h1>
				<p className="mt-3 max-w-md text-xl leading-snug font-extrabold">{tagline}</p>
			</div>
			<Art className="w-56 justify-self-center sm:w-72" />
		</div>
	</header>
)

export default PageHero
