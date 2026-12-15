import { LOGO_WORDS } from '@/lib/logo-tiles'

// Phones get SCORE stacked over BOARD so the tiles stay big enough to read
// beside the Games menu; from the sm breakpoint up it is one row.
const Logo = () => {
	return (
		<span className="flex flex-col gap-1 sm:flex-row" aria-hidden="true">
			{LOGO_WORDS.map((tiles, w) => (
				<span key={w} className="flex gap-1">
					{tiles.map(({ letter, color, tilt }, i) => (
						<span
							key={i}
							className="grid size-7 place-items-center rounded-[8px] border-2 border-ink font-heading text-lg leading-none text-ink sm:size-9 sm:rounded-[10px] sm:border-3 sm:text-xl"
							style={{ background: `var(--${color})`, rotate: `${tilt}deg` }}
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
