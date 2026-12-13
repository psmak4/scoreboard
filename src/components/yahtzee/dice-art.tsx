import type { SVGProps } from 'react'

const pip = (cx: number, cy: number) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={4.2} />

/** Two tumbling dice, used as the Yahtzee game art. */
export const DiceArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="14"
				y="30"
				width="50"
				height="50"
				rx="10"
				fill="#fff"
				transform="rotate(-14 39 55)"
			/>
			<rect
				x="56"
				y="12"
				width="50"
				height="50"
				rx="10"
				fill="var(--grape)"
				transform="rotate(12 81 37)"
			/>
		</g>
		<g fill="var(--ink)" transform="rotate(-14 39 55)">
			{[pip(27, 43), pip(51, 43), pip(39, 55), pip(27, 67), pip(51, 67)]}
		</g>
		<g fill="var(--ink)" transform="rotate(12 81 37)">
			{[pip(69, 25), pip(93, 25), pip(69, 37), pip(93, 37), pip(69, 49), pip(93, 49)]}
		</g>
	</svg>
)
