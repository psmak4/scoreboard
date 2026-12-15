import { LOGO_WORDS } from '@/lib/logo-tiles'

/**
 * Shown while a page's code loads (each game's pages load on first visit):
 * the SCORE tiles bobbing in turn. It waits a beat before appearing, so fast
 * loads show nothing, and holds still for people who prefer reduced motion.
 */
const PageLoading = () => (
	<div role="status" className="animate-fade-in-late flex flex-col items-center gap-4 py-16">
		<span className="flex gap-1.5" aria-hidden="true">
			{LOGO_WORDS[0].map(({ letter, color, tilt }, i) => (
				<span
					key={i}
					className="grid size-10 place-items-center rounded-[11px] border-3 border-ink font-heading text-2xl leading-none text-ink shadow-[3px_3px_0_var(--ink)] motion-safe:animate-tile-bob"
					style={{
						background: `var(--${color})`,
						rotate: `${tilt}deg`,
						animationDelay: `${i * 110}ms`,
					}}
				>
					{letter}
				</span>
			))}
		</span>
		<p className="font-extrabold text-muted-foreground">Shuffling the deck…</p>
	</div>
)

export default PageLoading
