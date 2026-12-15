import type { SVGProps } from 'react'

/** A fanned card: its rotation about the fan's pivot, color and number. */
const FAN = [
	{ angle: -36, fill: 'var(--tomato)', label: '4' },
	{ angle: -18, fill: 'var(--sun)', label: '5' },
	{ angle: 0, fill: 'var(--sky)', label: '6' },
	{ angle: 18, fill: '#fff', label: '7' },
	{ angle: 36, fill: 'var(--grape)', label: 'W' },
] as const

const PIVOT = { x: 122, y: 200 }

/**
 * The Phase 10 hero: a run fanned out in hand (a Wild on top), a gold check for a phase made,
 * and a ladder of ten phases, seven of them done. Its labels are SVG text in
 * Lilita One, which the sharing image renders with the app's fonts.
 */
export const Phase10HeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The run, fanned from a pivot below the cards. */}
		<g transform="translate(14 4) scale(0.86)">
			{FAN.map(({ angle, fill, label }) => (
				<g key={label} transform={`rotate(${angle} ${PIVOT.x} ${PIVOT.y})`}>
					<rect
						x={PIVOT.x - 30}
						y={22}
						width={60}
						height={88}
						rx={9}
						fill={fill}
						stroke="var(--ink)"
						strokeWidth={4}
						strokeLinejoin="round"
					/>
					<text
						x={PIVOT.x - 21}
						y={48}
						fontFamily="'Lilita One', sans-serif"
						fontSize={22}
						fill="var(--ink)"
					>
						{label}
					</text>
					{/* The top card, a Wild, gets a big label. */}
					{label === 'W' && (
						<text
							x={PIVOT.x}
							y={84}
							textAnchor="middle"
							fontFamily="'Lilita One', sans-serif"
							fontSize={40}
							fill="var(--ink)"
						>
							W
						</text>
					)}
				</g>
			))}
		</g>
		{/* Phase made: a gold stamp with a check. */}
		<g transform="rotate(12 232 30)">
			<circle cx={232} cy={30} r={24} fill="var(--sun)" stroke="var(--ink)" strokeWidth={4} />
			<path
				d="M221 31l8 8 15-17"
				fill="none"
				stroke="var(--ink)"
				strokeWidth={7}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</g>

		{/* The ten phases: seven made, three to go. */}
		<g stroke="var(--ink)" strokeWidth={3}>
			{Array.from({ length: 10 }, (_, i) => (
				<rect
					key={i}
					x={28 + i * 21}
					y={158}
					width={15}
					height={15}
					rx={4}
					fill={i < 7 ? 'var(--ink)' : '#fff'}
				/>
			))}
		</g>
	</svg>
)
