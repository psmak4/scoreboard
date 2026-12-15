import type { SVGProps } from 'react'

const Heart = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
	<path
		d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

const Diamond = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
	<path
		d="M0 -13l9 13-9 13-9-13z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--sky)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

/**
 * The Nertz hero: cards slapped down on the center piles from every side, one
 * still flying in, and a burst for the shout. No text, so it renders the same
 * in the app and in the sharing image.
 */
export const NertzHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The shout: a sun-yellow starburst behind everything. */}
		<path
			d="M196 10l9 18 19-7-4 20 20 6-17 12 12 16-20 1 1 20-17-11-11 17-6-19-19 6 8-18-17-10 19-7-5-20 20 5z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			{/* Left pile: a card back */}
			<g transform="rotate(-14 62 120)">
				<rect x="30" y="66" width="64" height="90" rx="10" fill="var(--grape)" />
				<rect x="40" y="76" width="44" height="70" rx="6" fill="none" strokeWidth={3} />
				<path d="M40 96l44 30M40 126l44-30" strokeWidth={3} />
			</g>
			{/* Center pile: two cards, a heart on top */}
			<rect
				x="98"
				y="62"
				width="64"
				height="90"
				rx="10"
				fill="var(--mint)"
				transform="rotate(6 130 107)"
			/>
			<rect
				x="96"
				y="58"
				width="64"
				height="90"
				rx="10"
				fill="#fff"
				transform="rotate(-3 128 103)"
			/>
			{/* Right pile */}
			<rect
				x="168"
				y="80"
				width="64"
				height="90"
				rx="10"
				fill="#fff"
				transform="rotate(12 200 125)"
			/>
			{/* A card flying in from the top left */}
			<rect
				x="52"
				y="6"
				width="44"
				height="62"
				rx="8"
				fill="var(--tangerine)"
				transform="rotate(-32 74 37)"
			/>
		</g>
		<g transform="rotate(-3 128 103)">
			<Heart x={128} y={101} s={1.6} />
			<Heart x={109} y={72} s={0.6} />
			<Heart x={147} y={132} s={0.6} />
		</g>
		<g transform="rotate(12 200 125)">
			<Diamond x={200} y={125} s={1.3} />
		</g>
		{/* Speed lines behind the flying card */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M14 26h18M8 40h20M18 54h14" />
		</g>
	</svg>
)
