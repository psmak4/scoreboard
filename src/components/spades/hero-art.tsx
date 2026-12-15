import type { SVGProps } from 'react'

/** A spade centered on (x, y); s = 1 is about 34 wide and 40 tall. */
const Spade = ({
	x,
	y,
	s = 1,
	fill = 'var(--ink)',
}: {
	x: number
	y: number
	s?: number
	fill?: string
}) => (
	<path
		d="M0 -20c-6 9-17 14-17 23 0 6 5 9 10 9 3 0 5-1 6-3-1 5-3 8-6 10h14c-3-2-5-5-6-10 1 2 3 3 6 3 5 0 10-3 10-9 0-9-11-14-17-23z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill={fill}
		stroke="var(--ink)"
		strokeWidth={3 / s}
		strokeLinejoin="round"
	/>
)

/**
 * The Spades hero: the ace of spades slammed down on a won trick, the
 * partners' stack of books beside it, and a bag of overtricks waiting to
 * bite. No text, so it renders the same in the app and in the sharing image.
 */
export const SpadesHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* A sun-yellow spotlight behind the trick */}
		<circle cx="132" cy="92" r="70" fill="var(--sun)" stroke="var(--ink)" strokeWidth={4} />
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			{/* Books already won: a squared-up stack of card backs */}
			<g transform="rotate(-10 52 120)">
				<rect x="18" y="86" width="64" height="88" rx="10" fill="var(--grape)" />
				<rect x="22" y="80" width="64" height="88" rx="10" fill="var(--grape)" />
				<rect x="26" y="74" width="64" height="88" rx="10" fill="var(--grape)" />
				<rect x="36" y="84" width="44" height="68" rx="6" fill="none" strokeWidth={3} />
				<path d="M36 104l44 28M36 132l44-28" strokeWidth={3} />
			</g>
			{/* The trick: two cards underneath, the ace on top */}
			<rect
				x="104"
				y="40"
				width="64"
				height="90"
				rx="10"
				fill="var(--sky)"
				transform="rotate(24 136 85)"
			/>
			<rect
				x="98"
				y="44"
				width="64"
				height="90"
				rx="10"
				fill="var(--tomato)"
				transform="rotate(-26 130 89)"
			/>
			<rect
				x="100"
				y="34"
				width="72"
				height="102"
				rx="11"
				fill="#fff"
				transform="rotate(-4 136 85)"
			/>
			{/* The bag of overtricks, tied at the neck */}
			<path
				d="M206 104c-16 8-26 26-24 44 1 14 12 22 30 22s31-8 32-22c2-18-8-36-24-44z"
				fill="var(--tangerine)"
			/>
			<path d="M204 104l-8-12c6 2 12 3 18 0s12-2 16 0l-10 12z" fill="var(--tangerine)" />
			<path d="M202 104h20" strokeWidth={5} strokeLinecap="round" />
		</g>
		<g transform="rotate(-4 136 85)">
			<Spade x={136} y={86} s={1.25} />
			<Spade x={114} y={52} s={0.38} />
			<Spade x={158} y={120} s={0.38} />
		</g>
		{/* A little spade stamped on the bag */}
		<Spade x={212} y={142} s={0.5} fill="#fff" />
		{/* Slam lines where the ace hit */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M176 30l10-12M190 44l14-6M160 22l2-14" />
		</g>
	</svg>
)
