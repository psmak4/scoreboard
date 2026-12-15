import type { SVGProps } from 'react'

/** Pip spots for faces 1 to 6 on a die drawn at 0,0 with side 48. */
const FACES: Record<number, [number, number][]> = {
	1: [[24, 24]],
	2: [
		[13, 13],
		[35, 35],
	],
	3: [
		[13, 13],
		[24, 24],
		[35, 35],
	],
	4: [
		[13, 13],
		[35, 13],
		[13, 35],
		[35, 35],
	],
	5: [
		[13, 13],
		[35, 13],
		[24, 24],
		[13, 35],
		[35, 35],
	],
	6: [
		[13, 12],
		[35, 12],
		[13, 24],
		[35, 24],
		[13, 36],
		[35, 36],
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
	<g transform={`translate(${x} ${y}) rotate(${angle} 24 24)`}>
		<rect
			width="48"
			height="48"
			rx="10"
			fill={fill}
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		{FACES[face].map(([cx, cy]) => (
			<circle
				key={`${cx}-${cy}`}
				cx={cx}
				cy={cy}
				r={face === 1 ? 7 : 4.4}
				fill={face === 1 ? 'var(--tomato)' : 'var(--ink)'}
			/>
		))}
	</g>
)

/** A poker chip seen from the side, for the stack of banked points. */
const Chip = ({ y, fill }: { y: number; fill: string }) => (
	<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
		<path d={`M196 ${y}v12a30 10 0 0 0 60 0v-12`} fill={fill} />
		<ellipse cx="226" cy={y} rx="30" ry="10" fill={fill} />
		<path d={`M206 ${y + 6}v10M226 ${y + 10}v10M246 ${y + 6}v10`} strokeWidth={3} />
	</g>
)

/**
 * The Farkle hero: six dice rolled across the table, a scoring roll of ones
 * and fives, beside a tall stack of banked chips. No text, so it renders the
 * same in the app and in the sharing image.
 */
export const FarkleHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 270 180" aria-hidden="true" {...props}>
		{/* The banked points: a stack of chips. */}
		<Chip y={150} fill="var(--sky)" />
		<Chip y={132} fill="var(--sun)" />
		<Chip y={114} fill="var(--tomato)" />
		<Chip y={96} fill="#fff" />
		<Chip y={78} fill="var(--grape)" />
		{/* Sparkles over the stack. */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M226 30v20M216 40h20M252 52v12M246 58h12" />
		</g>
		{/* Six dice, mid-roll. */}
		<Die x={8} y={118} angle={-12} face={1} />
		<Die x={62} y={124} angle={8} face={5} fill="var(--sky)" />
		<Die x={116} y={116} angle={-6} face={1} fill="var(--sun)" />
		<Die x={30} y={62} angle={16} face={3} fill="var(--tangerine)" />
		<Die x={88} y={56} angle={-18} face={5} />
		<Die x={142} y={64} angle={10} face={1} fill="var(--bubblegum)" />
		{/* Motion lines behind the dice. */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M40 34l10 12M66 26l4 14M112 28l-2 14" />
		</g>
	</svg>
)

/** The home page card: a die showing a one and a die showing a five. */
export const FarkleArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<Die x={12} y={32} angle={-14} face={1} />
		<Die x={60} y={12} angle={12} face={5} fill="var(--sun)" />
	</svg>
)
