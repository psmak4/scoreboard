import type { SVGProps } from 'react'

const ROW_COLORS = ['var(--tomato)', 'var(--sun)', 'var(--mint)', 'var(--sky)']

/** Which of the six cells drawn in each row are crossed off. */
const CROSSED = [
	[true, true, false, true, true, true],
	[true, false, true, true, false, false],
	[false, true, true, false, true, false],
	[true, true, true, false, false, false],
]

const Cross = ({ x, y, size }: { x: number; y: number; size: number }) => (
	<path
		d={`M${x + 3} ${y + 3}l${size - 6} ${size - 6}M${x + size - 3} ${y + 3}l${-(size - 6)} ${size - 6}`}
		stroke="var(--ink)"
		strokeWidth={3.4}
		strokeLinecap="round"
	/>
)

/** Pip spots for a few faces on a die drawn at 0,0 with side 40. */
const FACES: Record<number, [number, number][]> = {
	2: [
		[11, 11],
		[29, 29],
	],
	4: [
		[11, 11],
		[29, 11],
		[11, 29],
		[29, 29],
	],
	5: [
		[11, 11],
		[29, 11],
		[20, 20],
		[11, 29],
		[29, 29],
	],
	6: [
		[11, 10],
		[29, 10],
		[11, 20],
		[29, 20],
		[11, 30],
		[29, 30],
	],
}

const Die = ({
	x,
	y,
	angle,
	face,
	fill = '#fff',
}: {
	x: number
	y: number
	angle: number
	face: number
	fill?: string
}) => (
	<g transform={`translate(${x} ${y}) rotate(${angle} 20 20)`}>
		<rect
			width="40"
			height="40"
			rx="9"
			fill={fill}
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		{FACES[face].map(([cx, cy]) => (
			<circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3.8} fill="var(--ink)" />
		))}
	</g>
)

/** A padlock, for a locked row. */
const Lock = ({ x, y }: { x: number; y: number }) => (
	<g
		transform={`translate(${x} ${y})`}
		stroke="var(--ink)"
		strokeWidth={3}
		strokeLinejoin="round"
	>
		<path d="M5 9V6a6 6 0 0 1 12 0v3" fill="none" strokeLinecap="round" />
		<rect x="1" y="9" width="20" height="14" rx="3" fill="#fff" />
	</g>
)

/**
 * The Qwixx hero: a score sheet with four colored rows crossed off left to
 * right, the red row locked, and six dice rolling past it. No text, so it
 * renders the same in the app and in the sharing image.
 */
export const QwixxHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g transform="rotate(-5 100 92)">
			<rect
				x="8"
				y="18"
				width="186"
				height="148"
				rx="14"
				fill="#fff"
				stroke="var(--ink)"
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			{ROW_COLORS.map((color, row) => {
				const y = 30 + row * 33
				return (
					<g key={color}>
						<rect
							x="18"
							y={y}
							width="166"
							height="27"
							rx="7"
							fill={color}
							stroke="var(--ink)"
							strokeWidth={3}
						/>
						{CROSSED[row].map((crossed, cell) => {
							const x = 24 + cell * 22
							return (
								<g key={cell}>
									<rect
										x={x}
										y={y + 5}
										width="17"
										height="17"
										rx="3"
										fill="#fff"
										stroke="var(--ink)"
										strokeWidth={2}
									/>
									{crossed && <Cross x={x} y={y + 5} size={17} />}
								</g>
							)
						})}
						<circle
							cx="169"
							cy={y + 13.5}
							r="9"
							fill="#fff"
							stroke="var(--ink)"
							strokeWidth={2}
						/>
						{row === 0 && <Cross x={160} y={y + 4.5} size={18} />}
					</g>
				)
			})}
		</g>
		<Lock x={176} y={4} />
		{/* Six dice: two white, one in each row color. */}
		<Die x={210} y={22} angle={14} face={5} />
		<Die x={214} y={72} angle={-10} face={6} />
		<Die x={206} y={124} angle={8} face={2} fill="var(--tomato)" />
		<Die x={150} y={134} angle={-14} face={4} fill="var(--sun)" />
		<Die x={96} y={136} angle={12} face={6} fill="var(--mint)" />
		<Die x={40} y={134} angle={-6} face={2} fill="var(--sky)" />
	</svg>
)

/**
 * The home page card picture: a corner of the sheet, four rows with their
 * first crosses, and a white die.
 */
export const QwixxArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g transform="rotate(-6 50 50)">
			<rect
				x="6"
				y="10"
				width="88"
				height="78"
				rx="10"
				fill="#fff"
				stroke="var(--ink)"
				strokeWidth={4}
			/>
			{ROW_COLORS.map((color, row) => {
				const y = 17 + row * 17
				return (
					<g key={color}>
						<rect
							x="12"
							y={y}
							width="76"
							height="14"
							rx="4"
							fill={color}
							stroke="var(--ink)"
							strokeWidth={2.5}
						/>
						{[0, 1, 2].map((cell) =>
							CROSSED[row][cell] ? (
								<path
									key={cell}
									d={`M${17 + cell * 14} ${y + 3}l8 8M${25 + cell * 14} ${y + 3}l-8 8`}
									stroke="var(--ink)"
									strokeWidth={2.6}
									strokeLinecap="round"
								/>
							) : null,
						)}
					</g>
				)
			})}
		</g>
		<Die x={74} y={48} angle={14} face={5} />
	</svg>
)
