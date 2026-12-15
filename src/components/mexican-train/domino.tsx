import type { SVGProps } from 'react'

/**
 * Where the pips sit on one half of a domino, as cells of a 3×3 grid read row
 * by row (0 is top left, 4 the middle, 8 bottom right). Ends above 9 show
 * their number instead, since a 3×3 grid runs out of room.
 */
const PIP_CELLS: Record<number, number[]> = {
	0: [],
	1: [4],
	2: [0, 8],
	3: [0, 4, 8],
	4: [0, 2, 6, 8],
	5: [0, 2, 4, 6, 8],
	6: [0, 2, 3, 5, 6, 8],
	7: [0, 2, 3, 4, 5, 6, 8],
	8: [0, 1, 2, 3, 5, 6, 7, 8],
	9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
}

type HalfProps = {
	/** The top-left corner of this half, which is a `size` × `size` square. */
	x: number
	y: number
	size: number
	value: number
}

/** One end of a domino: its pips, or its number when it's above 9. */
const Half = ({ x, y, size, value }: HalfProps) => {
	const cells = PIP_CELLS[value]
	if (!cells) {
		return (
			<text
				x={x + size / 2}
				y={y + size / 2}
				dy="0.36em"
				textAnchor="middle"
				fontFamily="'Lilita One', sans-serif"
				fontSize={size * 0.62}
				fill="var(--ink)"
				stroke="none"
			>
				{value}
			</text>
		)
	}
	const step = size / 4
	return (
		<g fill="var(--ink)" stroke="none">
			{cells.map((cell) => (
				<circle
					key={cell}
					cx={x + step * (1 + (cell % 3))}
					cy={y + step * (1 + Math.floor(cell / 3))}
					r={size * 0.085}
				/>
			))}
		</g>
	)
}

type TileProps = {
	x: number
	y: number
	/** The width of one end; the tile is twice this long. */
	size: number
	ends: [number, number]
	/** Stand it on end (one end above the other) instead of lying flat. */
	vertical?: boolean
	fill?: string
	strokeWidth?: number
}

/**
 * A domino drawn inside another SVG: two square ends split by a line. Lying
 * flat it's `2 × size` wide; on end it's `2 × size` tall.
 */
export const DominoTile = ({
	x,
	y,
	size,
	ends,
	vertical = false,
	fill = '#fff',
	strokeWidth = 3,
}: TileProps) => {
	const w = vertical ? size : size * 2
	const h = vertical ? size * 2 : size
	const [a, b] = ends
	return (
		<g>
			<rect
				x={x}
				y={y}
				width={w}
				height={h}
				rx={size * 0.18}
				fill={fill}
				stroke="var(--ink)"
				strokeWidth={strokeWidth}
				strokeLinejoin="round"
			/>
			<path
				d={
					vertical
						? `M${x + size * 0.18} ${y + size}H${x + size * 0.82}`
						: `M${x + size} ${y + size * 0.18}V${y + size * 0.82}`
				}
				stroke="var(--ink)"
				strokeWidth={strokeWidth * 0.8}
				strokeLinecap="round"
			/>
			<Half x={x} y={y} size={size} value={a} />
			<Half x={vertical ? x : x + size} y={vertical ? y + size : y} size={size} value={b} />
		</g>
	)
}

/** A double standing on end, on its own: the round's engine. */
export const EngineDouble = ({ value, ...props }: SVGProps<SVGSVGElement> & { value: number }) => (
	<svg viewBox="0 0 44 84" aria-hidden="true" {...props}>
		<DominoTile x={3} y={3} size={38} ends={[value, value]} vertical strokeWidth={3.5} />
	</svg>
)
