import type { SVGProps } from 'react'

/** A five's pips: the card every cribbage player hopes to cut. */
const FIVE_PIPS = [
	[-11, -18],
	[11, -18],
	[0, 0],
	[-11, 18],
	[11, 18],
]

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

/** Holes along one track, in the board's usual groups of five. */
const trackHoles = (y: number) =>
	Array.from({ length: 20 }, (_, i) => ({ x: 38 + i * 9 + Math.floor(i / 5) * 6, y }))

const TRACKS = [104, 118, 132]

/** A peg standing in a hole: a rounded stick with a ball on top. */
const Peg = ({ x, y, color }: { x: number; y: number; color: string }) => (
	<g stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round">
		<rect x={x - 4.5} y={y - 26} width="9" height="28" rx="4.5" fill={color} />
		<circle cx={x} cy={y - 28} r="8" fill={color} />
	</g>
)

/**
 * The Cribbage hero: a peg board racing toward the game hole, with a jack and
 * a five fanned behind it for fifteen-two. No text, so it renders the same in
 * the app and in the sharing image.
 */
export const CribbageHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* A burst for the big hand, behind the cards. */}
		<path
			d="M200 4l8 16 17-6-3 18 18 5-15 11 11 14-18 1 1 18-15-10-10 15-5-17-17 5 7-16-15-9 17-6-4-18 18 5z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		{/* The jack: a card with a crown */}
		<g transform="rotate(-16 108 96)">
			<rect
				x="78"
				y="16"
				width="60"
				height="84"
				rx="10"
				fill="var(--grape)"
				stroke="var(--ink)"
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			<path
				d="M94 64l-3-24 11 10 6-14 6 14 11-10-3 24z"
				fill="var(--sun)"
				stroke="var(--ink)"
				strokeWidth={3}
				strokeLinejoin="round"
			/>
		</g>
		{/* The five */}
		<g transform="rotate(10 166 96)">
			<rect
				x="136"
				y="14"
				width="60"
				height="84"
				rx="10"
				fill="#fff"
				stroke="var(--ink)"
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			{FIVE_PIPS.map(([dx, dy]) => (
				<Heart key={`${dx},${dy}`} x={166 + dx} y={54 + dy} s={0.55} />
			))}
		</g>
		{/* The board */}
		<g transform="rotate(-6 130 118)">
			<rect
				x="18"
				y="88"
				width="230"
				height="62"
				rx="18"
				fill="var(--butter)"
				stroke="var(--ink)"
				strokeWidth={4}
			/>
			{TRACKS.flatMap((y) =>
				trackHoles(y).map(({ x }) => (
					<circle key={`${x},${y}`} cx={x} cy={y} r="2.4" fill="var(--ink)" />
				)),
			)}
			{/* The game hole at the end, ringed. */}
			<circle cx="232" cy="118" r="6" fill="var(--ink)" />
			<circle cx="232" cy="118" r="10" fill="none" stroke="var(--ink)" strokeWidth={2.5} />
			<Peg x={146} y={104} color="var(--sky)" />
			<Peg x={203} y={118} color="var(--tomato)" />
			<Peg x={95} y={132} color="var(--mint)" />
		</g>
	</svg>
)
