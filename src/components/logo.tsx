import { cn } from 'cn'

// Each letter gets its own tile, cycling through the Game Night Pop palette with a
// little tilt so the word looks like a row of tossed game pieces.
const WORDS = [
	[
		{ letter: 'S', color: 'bg-tomato', tilt: '-rotate-8' },
		{ letter: 'C', color: 'bg-sun', tilt: 'rotate-4' },
		{ letter: 'O', color: 'bg-sky', tilt: '-rotate-3' },
		{ letter: 'R', color: 'bg-mint', tilt: 'rotate-6' },
		{ letter: 'E', color: 'bg-grape', tilt: '-rotate-5' },
	],
	[
		{ letter: 'B', color: 'bg-tangerine', tilt: 'rotate-3' },
		{ letter: 'O', color: 'bg-bubblegum', tilt: '-rotate-6' },
		{ letter: 'A', color: 'bg-sun', tilt: 'rotate-5' },
		{ letter: 'R', color: 'bg-sky', tilt: '-rotate-4' },
		{ letter: 'D', color: 'bg-mint', tilt: 'rotate-7' },
	],
]

// Phones get SCORE stacked over BOARD so the tiles stay big enough to read
// beside the Games menu; from the sm breakpoint up it is one row.
const Logo = () => {
	return (
		<span className="flex flex-col gap-1 sm:flex-row" aria-hidden="true">
			{WORDS.map((tiles, w) => (
				<span key={w} className="flex gap-1">
					{tiles.map(({ letter, color, tilt }, i) => (
						<span
							key={i}
							className={cn(
								'grid size-7 place-items-center rounded-[8px] border-2 border-ink font-heading text-lg leading-none text-ink transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-0 sm:size-9 sm:rounded-[10px] sm:border-3 sm:text-xl',
								color,
								tilt,
							)}
							style={{ transitionDelay: `${(w * tiles.length + i) * 25}ms` }}
						>
							{letter}
						</span>
					))}
				</span>
			))}
		</span>
	)
}

export default Logo
