import type { SVGProps } from 'react'

/** One numbered card, its number big in the middle and small in the corner. */
const NumberCard = ({
	x,
	y,
	angle,
	fill,
	label,
	corner = false,
	pivot,
}: {
	x: number
	y: number
	angle: number
	fill: string
	label: string
	/** Put the number small in the top-left corner, the part the next card leaves showing. */
	corner?: boolean
	/** Where it turns about; its bottom center unless given. */
	pivot?: [number, number]
}) => (
	<g transform={`rotate(${angle} ${pivot?.[0] ?? x + 30} ${pivot?.[1] ?? y + 88})`}>
		<rect
			x={x}
			y={y}
			width="60"
			height="88"
			rx="10"
			fill={fill}
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<rect
			x={x + 7}
			y={y + 7}
			width="46"
			height="74"
			rx="6"
			fill="none"
			stroke="#fff"
			strokeWidth={3}
		/>
		<text
			x={corner ? x + 11 : x + 30}
			y={corner ? y + 30 : y + 58}
			textAnchor={corner ? 'start' : 'middle'}
			fontFamily="'Lilita One', sans-serif"
			fontSize={corner ? 20 : label.length > 1 ? 30 : 34}
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={2}
			paintOrder="stroke"
		>
			{label}
		</text>
	</g>
)

/** A face-down card: ink back with a white diamond. */
const BackCard = ({ x, y, angle }: { x: number; y: number; angle: number }) => (
	<g transform={`rotate(${angle} ${x + 30} ${y + 44})`}>
		<rect
			x={x}
			y={y}
			width="60"
			height="88"
			rx="10"
			fill="var(--ink)"
			stroke="var(--ink)"
			strokeWidth={4}
		/>
		<rect
			x={x + 7}
			y={y + 7}
			width="46"
			height="74"
			rx="6"
			fill="none"
			stroke="var(--sun)"
			strokeWidth={3}
		/>
		<path
			d={`M${x + 30} ${y + 26}l12 18-12 18-12-18z`}
			fill="var(--sun)"
			stroke="var(--sun)"
			strokeWidth={2}
			strokeLinejoin="round"
		/>
	</g>
)

/**
 * The Skip-Bo hero: the stockpile's last card flying off the pile on the
 * left, toward a build pile on the right fanned out to show 10, 11 and 12. Original art, no
 * game logos; its only text is numbers, drawn in Lilita One like Uno's art.
 */
export const SkipBoHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The stockpile: two cards left, the top one on its way out */}
		<BackCard x={16} y={84} angle={-5} />
		<BackCard x={22} y={80} angle={3} />
		<NumberCard x={66} y={14} angle={16} fill="var(--grape)" label="1" />
		{/* Motion ticks: the stockpile's last card is on its way to the pile */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M40 52l14 6M34 70h16M140 30l12-6" />
		</g>
		{/* The build pile, fanned so 10 and 11 peek out under the 12 */}
		<NumberCard
			x={170}
			y={52}
			angle={-24}
			pivot={[200, 176]}
			fill="var(--sun)"
			label="10"
			corner
		/>
		<NumberCard
			x={170}
			y={52}
			angle={-6}
			pivot={[200, 176]}
			fill="var(--mint)"
			label="11"
			corner
		/>
		<NumberCard x={170} y={52} angle={14} pivot={[200, 176]} fill="var(--tomato)" label="12" />
		{/* A little star burst for the finished pile */}
		<path
			d="M238 8l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={3}
			strokeLinejoin="round"
		/>
	</svg>
)
