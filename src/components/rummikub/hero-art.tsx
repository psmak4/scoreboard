import type { SVGProps } from 'react'

/** One number tile standing in the rack. */
const Tile = ({ x, tilt, color }: { x: number; tilt: number; color: string }) => (
	<g transform={`rotate(${tilt} ${x + 21} 140)`}>
		<rect
			x={x}
			y="78"
			width="42"
			height="58"
			rx="8"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<text
			x={x + 21}
			y="113"
			textAnchor="middle"
			fontFamily="'Lilita One', sans-serif"
			fontSize="30"
			fill={color}
			stroke="var(--ink)"
			strokeWidth={color === 'var(--ink)' ? 0 : 1.5}
		>
			7
		</text>
		<circle cx={x + 21} cy="125" r="3.5" fill="var(--ink)" />
	</g>
)

/**
 * The Rummikub hero: a group of four 7s standing on a rack, a smiling joker
 * flying in with a burst behind it, and face-down tiles waiting in the pool.
 * Its numbers are SVG text in Lilita One, which the sharing image renders with
 * the app's fonts.
 */
export const RummikubHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The burst behind the joker */}
		<path
			d="M206 4l8 15 16-6-3 17 17 5-14 10 10 14-17 1 1 17-15-9-9 14-5-16-16 5 7-15-14-9 16-6-4-17 17 4z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		{/* The pool: face-down tiles */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="18"
				y="22"
				width="36"
				height="48"
				rx="7"
				fill="var(--mint)"
				transform="rotate(-16 36 46)"
			/>
			<rect
				x="46"
				y="14"
				width="36"
				height="48"
				rx="7"
				fill="var(--mint)"
				transform="rotate(10 64 38)"
			/>
		</g>
		{/* The back of the rack */}
		<path
			d="M18 100h224l6 42H12z"
			fill="var(--grape)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<Tile x={26} tilt={-4} color="var(--ink)" />
		<Tile x={76} tilt={-1} color="var(--tomato)" />
		<Tile x={126} tilt={2} color="var(--sky)" />
		<Tile x={176} tilt={4} color="var(--tangerine)" />
		{/* The front ledge of the rack */}
		<path
			d="M8 136h244l-8 32H16z"
			fill="var(--grape)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		{/* The joker, flying in */}
		<g transform="rotate(16 206 40)">
			<rect
				x="186"
				y="12"
				width="40"
				height="54"
				rx="8"
				fill="#fff"
				stroke="var(--ink)"
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			<circle cx="199" cy="32" r="3.5" fill="var(--ink)" />
			<circle cx="213" cy="32" r="3.5" fill="var(--ink)" />
			<path
				d="M195 42q11 12 22 0"
				fill="none"
				stroke="var(--tomato)"
				strokeWidth={4}
				strokeLinecap="round"
			/>
		</g>
		{/* Speed lines behind the joker */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M150 22h18M146 36h20M154 50h14" />
		</g>
	</svg>
)
