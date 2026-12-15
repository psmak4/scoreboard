import type { SVGProps } from 'react'

/** A heart centered on (x, y); s = 1 is about 18 wide and 16 tall. */
const Heart = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
	<path
		d="M0 7C-9 0-9-8-4.5-8-2-8 0-6 0-4 0-6 2-8 4.5-8 9-8 9 0 0 7z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

/** A diamond centered on (x, y); s = 1 is 14 wide and 20 tall. */
const Diamond = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
	<path
		d="M0-10L7 0 0 10-7 0z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

/**
 * A jack: a card with a crowned head and shoulders and its suit in two
 * corners. Drawn on a 64 × 92 card with its top-left corner at (0, 0).
 */
const Jack = ({ Suit, coat }: { Suit: typeof Heart; coat: string }) => (
	<g>
		<rect
			width="64"
			height="92"
			rx="10"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<g stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round">
			{/* Shoulders */}
			<path d="M14 80c0-14 8-22 18-22s18 8 18 22z" fill={coat} />
			{/* Face */}
			<circle cx="32" cy="46" r="12" fill="var(--butter)" />
			{/* Cap with a feather tip */}
			<path d="M18 40c2-10 8-14 14-14s12 4 14 14z" fill="var(--sun)" />
			<path d="M44 30l8-8" strokeLinecap="round" />
		</g>
		<circle cx="28" cy="47" r="1.8" fill="var(--ink)" />
		<circle cx="36" cy="47" r="1.8" fill="var(--ink)" />
		<Suit x={12} y={14} s={0.6} />
		<Suit x={52} y={78} s={0.6} />
	</g>
)

/**
 * The Euchre hero: the two bowers (jack of hearts and jack of diamonds) fanned
 * in the spotlight, with the classic score keeper beside them, a five laid
 * over a six to count points. No text, so it renders the same in the app and
 * in the sharing image.
 */
export const EuchreHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<circle cx="150" cy="92" r="70" fill="var(--sun)" stroke="var(--ink)" strokeWidth={4} />
		{/* The score keeper: a six of hearts face up, a face-down card over it */}
		<g transform="rotate(-12 50 120)">
			<rect
				x="16"
				y="74"
				width="64"
				height="92"
				rx="10"
				fill="#fff"
				stroke="var(--ink)"
				strokeWidth={4}
			/>
			{[0, 1, 2].map((row) =>
				[30, 66].map((x) => <Heart key={`${row}-${x}`} x={x} y={92 + row * 26} s={0.7} />),
			)}
			<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
				<rect
					x="40"
					y="78"
					width="64"
					height="92"
					rx="10"
					fill="var(--mint)"
					transform="rotate(14 72 124)"
				/>
				<rect
					x="50"
					y="90"
					width="44"
					height="68"
					rx="6"
					fill="none"
					strokeWidth={3}
					transform="rotate(14 72 124)"
				/>
			</g>
		</g>
		{/* The bowers: left bower under, right bower on top */}
		<g transform="translate(112 30) rotate(-14 32 46)">
			<Jack Suit={Diamond} coat="var(--grape)" />
		</g>
		<g transform="translate(152 36) rotate(12 32 46)">
			<Jack Suit={Heart} coat="var(--sky)" />
		</g>
		{/* Sparkle where trump got called */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M232 40l12-8M236 62h14M222 22l6-12" />
		</g>
	</svg>
)

/** Two jacks fanned, a heart and a diamond: the Euchre game art. */
export const EuchreArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g transform="translate(24 6) scale(0.8) rotate(-12 32 92)">
			<Jack Suit={Diamond} coat="var(--grape)" />
		</g>
		<g transform="translate(46 8) scale(0.8) rotate(10 32 92)">
			<Jack Suit={Heart} coat="var(--sky)" />
		</g>
	</svg>
)
