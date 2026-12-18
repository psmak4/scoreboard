import type { SVGProps } from 'react'

const W = 34
const H = 46
const FONT = "'Lilita One', sans-serif"

/** A card's face color by value, low to high: blue for minus cards, then green, yellow and red. */
const cardColor = (value: number) =>
	value < 0
		? 'var(--grape)'
		: value === 0
			? '#bcd3ff'
			: value <= 4
				? 'var(--mint)'
				: value <= 8
					? 'var(--sun)'
					: 'var(--tomato)'

/** A face-up card with its number in the middle. */
const Face = ({
	x,
	y,
	value,
	scale = 1,
}: {
	x: number
	y: number
	value: number
	scale?: number
}) => (
	<g transform={`translate(${x} ${y}) scale(${scale})`}>
		<rect
			width={W}
			height={H}
			rx="6"
			fill={cardColor(value)}
			stroke="var(--ink)"
			strokeWidth={3.5}
			strokeLinejoin="round"
		/>
		<ellipse
			cx={W / 2}
			cy={H / 2}
			rx={11.5}
			ry={15}
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={2}
		/>
		<text
			x={W / 2}
			y={H / 2 + 7.5}
			textAnchor="middle"
			fontFamily={FONT}
			fontSize={value < 0 || value > 9 ? 17 : 21}
			fill="var(--ink)"
		>
			{value < 0 ? `−${-value}` : value}
		</text>
	</g>
)

/** A face-down card: a pink back with a little cloud. */
const Back = ({ x, y }: { x: number; y: number }) => (
	<g transform={`translate(${x} ${y})`}>
		<rect
			width={W}
			height={H}
			rx="6"
			fill="var(--bubblegum)"
			stroke="var(--ink)"
			strokeWidth={3.5}
			strokeLinejoin="round"
		/>
		<path
			d="M9 27a5 5 0 0 1 3-9 7 7 0 0 1 13 1 4.5 4.5 0 0 1 1 8z"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={2}
			strokeLinejoin="round"
		/>
	</g>
)

const COL = W + 6
const ROW = H + 6

/**
 * The Skyjo hero: a player's grid of twelve cards, a few still face down,
 * and its last column of three matching 7s lifting off the table, cleared.
 */
export const SkyjoHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The grid: three columns still on the table */}
		<g transform="translate(22 22)">
			<Face x={0} y={0} value={-2} />
			<Face x={0} y={ROW} value={0} />
			<Face x={0} y={ROW * 2} value={3} />
			<Back x={COL} y={0} />
			<Face x={COL} y={ROW} value={-1} />
			<Face x={COL} y={ROW * 2} value={1} />
			<Face x={COL * 2} y={0} value={4} />
			<Back x={COL * 2} y={ROW} />
			<Face x={COL * 2} y={ROW * 2} value={12} />
			{/* Where the cleared column was */}
			<rect
				x={COL * 3}
				y={0}
				width={W}
				height={ROW * 2 + H}
				rx="6"
				fill="none"
				stroke="var(--ink)"
				strokeOpacity={0.35}
				strokeWidth={2.5}
				strokeDasharray="6 5"
			/>
		</g>
		{/* Three 7s in a column: cleared, flying off */}
		<g transform="rotate(12 214 100)">
			<Face x={198} y={26} value={7} />
			<Face x={198} y={76} value={7} />
			<Face x={198} y={126} value={7} />
		</g>
		<g stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" fill="none">
			<path d="M186 54l-10-4M180 104l-12-2M172 152l-10 1" />
		</g>
		{/* A sparkle for the clear */}
		<path
			d="M246 120l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={2.5}
			strokeLinejoin="round"
		/>
	</svg>
)

/** The home page card art: three cards fanned out, a −2, a 0 and a 12. */
export const SkyjoCardArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g transform="rotate(-16 40 90)">
			<Face x={14} y={24} value={-2} scale={1.25} />
		</g>
		<g transform="rotate(14 84 90)">
			<Face x={62} y={24} value={12} scale={1.25} />
		</g>
		<Face x={39} y={18} value={0} scale={1.25} />
	</svg>
)
