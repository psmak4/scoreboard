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
			<circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={4.4} fill="var(--ink)" />
		))}
	</g>
)

/**
 * The Yahtzee hero: a dice cup tipped over, five dice tumbling out and every
 * one a six, with a burst for the shout. No text, so it renders the same in the
 * app and in the sharing image.
 */
export const YahtzeeHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The shout: a sun-yellow starburst behind the dice. */}
		<path
			d="M206 4l10 21 22-7-5 22 22 7-19 13 14 19-23 1 1 22-20-13-12 19-8-21-22 6 10-20-19-12 22-8-6-22 23 7z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		{/* The cup, tipped on its side with its mouth to the right. */}
		<g
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
			transform="rotate(-16 50 124)"
		>
			<path d="M6 98l72-12v76l-72-12z" fill="var(--tomato)" />
			<path d="M22 98v54M40 95v60M58 92v66" fill="none" strokeWidth={3} opacity={0.3} />
			<ellipse cx="78" cy="124" rx="13" ry="38" fill="var(--ink)" />
		</g>
		{/* Five dice tumbling out, all sixes. */}
		<Die x={92} y={122} angle={-10} face={6} />
		<Die x={148} y={128} angle={14} face={6} fill="var(--mint)" />
		<Die x={204} y={118} angle={-6} face={6} fill="var(--sky)" />
		<Die x={112} y={60} angle={22} face={6} fill="var(--tangerine)" />
		<Die x={170} y={66} angle={-14} face={6} />
		{/* Motion lines behind the flying dice */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M84 40l12 8M74 58l14 4" />
		</g>
	</svg>
)
