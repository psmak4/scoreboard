import type { SVGProps } from 'react'

const HEART = 'M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z'
const SPADE = 'M0 -13c-4 7-13 10-13 17 0 6 7 8 11 3l-3 8h10l-3-8c4 5 11 3 11-3 0-7-9-10-13-17z'

const Heart = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
	<path
		d={HEART}
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

/**
 * The Hearts hero: a hand of hearts fanned out, the queen of spades (a big
 * spade with a crown) on top, and a crescent moon with stars for shooting the
 * moon. No text, so it renders the same in the app and in the sharing image.
 */
export const HeartsHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The moon to shoot for, with a few stars */}
		<path
			d="M222 14a26 26 0 1 0 22 40 21 21 0 1 1-22-40z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<g fill="var(--sun)" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round">
			<path d="M172 22l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" />
			<path d="M246 78l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" />
		</g>
		{/* The hand: hearts fanned behind the queen */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<g transform="rotate(-26 100 170)">
				<rect x="58" y="58" width="58" height="82" rx="9" fill="#fff" />
			</g>
			<g transform="rotate(-10 110 170)">
				<rect x="70" y="50" width="58" height="82" rx="9" fill="var(--bubblegum)" />
			</g>
			<g transform="rotate(26 160 170)">
				<rect x="142" y="58" width="58" height="82" rx="9" fill="#fff" />
			</g>
		</g>
		<g transform="rotate(-26 100 170)">
			<Heart x={87} y={98} s={1.2} />
		</g>
		<g transform="rotate(-10 110 170)">
			<Heart x={99} y={90} s={1.2} />
		</g>
		<g transform="rotate(26 160 170)">
			<Heart x={171} y={98} s={1.2} />
		</g>
		{/* The queen of spades, front and center */}
		<g transform="rotate(6 140 170)">
			<rect
				x="104"
				y="44"
				width="62"
				height="88"
				rx="9"
				fill="var(--sky)"
				stroke="var(--ink)"
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			<path
				d="M121 68l5-12 9 8 9-8 5 12z"
				fill="var(--sun)"
				stroke="var(--ink)"
				strokeWidth={3}
				strokeLinejoin="round"
			/>
			<path
				d={SPADE}
				transform="translate(135 94) scale(1.45)"
				fill="var(--ink)"
				stroke="var(--ink)"
				strokeWidth={1.5}
				strokeLinejoin="round"
			/>
		</g>
		{/* Hearts tumbling out of the trick */}
		<Heart x={40} y={44} s={0.9} />
		<Heart x={26} y={150} s={0.7} />
		<Heart x={226} y={150} s={0.8} />
	</svg>
)
