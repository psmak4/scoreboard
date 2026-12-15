import type { SVGProps } from 'react'

type Pip = { x: number; y: number; s?: number }

const Heart = ({ x, y, s = 1 }: Pip) => (
	<path
		d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

const Spade = ({ x, y, s = 1 }: Pip) => (
	<path
		d="M0 -13c-4 7-13 10-13 17 0 6 7 8 11 3l-3 9h10l-3-9c4 5 11 3 11-3 0-7-9-10-13-17z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--ink)"
		stroke="var(--ink)"
		strokeWidth={2 / s}
		strokeLinejoin="round"
	/>
)

const Diamond = ({ x, y, s = 1 }: Pip) => (
	<path
		d="M0 -13l9 13-9 13-9-13z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--sky)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

const Club = ({ x, y, s = 1 }: Pip) => (
	<g
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--mint)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	>
		<path d="M-2 2l-3 11h10l-3-11z" />
		<circle cx="0" cy="-6" r="6" />
		<circle cx="-6.5" cy="3" r="6" />
		<circle cx="6.5" cy="3" r="6" />
	</g>
)

const card = { width: 56, height: 80, rx: 9, fill: '#fff', stroke: 'var(--ink)', strokeWidth: 4 }

/**
 * The Rummy hero: a run of hearts laid down on the table, a set of aces fanned
 * beside it, and the last card going out onto the discard pile. No text, so it
 * renders the same in the app and in the sharing image.
 */
export const RummyHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The discard pile, top left, with the last card landing on it. */}
		<g strokeLinejoin="round">
			<rect {...card} x="14" y="6" fill="var(--sun)" transform="rotate(-10 42 46)" />
			<rect {...card} x="16" y="4" fill="var(--sun)" transform="rotate(5 44 44)" />
			<g transform="rotate(5 44 44)" stroke="var(--ink)" strokeWidth={3} fill="none">
				<rect x="24" y="12" width="40" height="64" rx="5" />
				<path d="M24 28l40 32M24 60l40-32" />
			</g>
		</g>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M84 10l8-6M88 22h10M84 34l8 5" />
		</g>

		{/* The set: three aces fanned from one corner. */}
		<g strokeLinejoin="round">
			<g transform="rotate(-34 214 168)">
				<rect {...card} x="186" y="80" />
				<Club x={198} y={96} s={0.6} />
			</g>
			<g transform="rotate(-10 214 168)">
				<rect {...card} x="186" y="80" />
				<Diamond x={198} y={96} s={0.6} />
			</g>
			<g transform="rotate(10 214 168)">
				<rect {...card} x="186" y="80" />
				<Spade x={198} y={96} s={0.6} />
				<Spade x={214} y={122} s={1.3} />
			</g>
		</g>

		{/* The run: four hearts in a row, each card a step up. */}
		<g strokeLinejoin="round" transform="translate(-12 -8) rotate(-4 90 140)">
			<rect {...card} x="20" y="96" />
			<Heart x={32} y={110} s={0.5} />
			<Heart x={32} y={156} s={0.5} />
			<rect {...card} x="48" y="92" />
			<Heart x={60} y={106} s={0.5} />
			<Heart x={60} y={129} s={0.5} />
			<Heart x={60} y={152} s={0.5} />
			<rect {...card} x="76" y="88" />
			<Heart x={88} y={102} s={0.5} />
			<Heart x={88} y={117} s={0.5} />
			<Heart x={88} y={132} s={0.5} />
			<Heart x={88} y={147} s={0.5} />
			<rect {...card} x="104" y="84" />
			<Heart x={118} y={100} s={0.55} />
			<Heart x={146} y={100} s={0.55} />
			<Heart x={132} y={124} s={0.8} />
			<Heart x={118} y={148} s={0.55} />
			<Heart x={146} y={148} s={0.55} />
		</g>

		{/* Sparkles for going out. */}
		<path
			d="M188 12l5 15 15 5-15 5-5 15-5-15-15-5 15-5z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={3.5}
			strokeLinejoin="round"
		/>
		<path
			d="M232 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={3}
			strokeLinejoin="round"
		/>
		<path
			d="M140 34l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={2.5}
			strokeLinejoin="round"
		/>
	</svg>
)
