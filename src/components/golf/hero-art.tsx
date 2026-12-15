import type { SVGProps } from 'react'

const CARD_W = 38
const CARD_H = 52

/** A face-down card: a grape back with a lattice. */
const CardBack = ({ x, y }: { x: number; y: number }) => (
	<g>
		<rect x={x} y={y} width={CARD_W} height={CARD_H} rx="7" fill="var(--grape)" />
		<rect
			x={x + 6}
			y={y + 6}
			width={CARD_W - 12}
			height={CARD_H - 12}
			rx="4"
			fill="none"
			strokeWidth={2.5}
		/>
		<path
			d={`M${x + 6} ${y + 18}l26 16M${x + 6} ${y + 34}l26-16`}
			strokeWidth={2.5}
			fill="none"
		/>
	</g>
)

/** A face-up card with one suit pip in the middle. */
const CardFace = ({ x, y, pip }: { x: number; y: number; pip: 'heart' | 'club' | 'diamond' }) => {
	const cx = x + CARD_W / 2
	const cy = y + CARD_H / 2
	return (
		<g>
			<rect x={x} y={y} width={CARD_W} height={CARD_H} rx="7" fill="#fff" />
			{pip === 'heart' && (
				<path
					d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
					transform={`translate(${cx} ${cy - 2}) scale(0.95)`}
					fill="var(--tomato)"
					strokeWidth={2.6}
				/>
			)}
			{pip === 'diamond' && (
				<path
					d="M0 -12l8 12-8 12-8-12z"
					transform={`translate(${cx} ${cy})`}
					fill="var(--tangerine)"
					strokeWidth={2.5}
				/>
			)}
			{pip === 'club' && (
				<g transform={`translate(${cx} ${cy})`} fill="var(--ink)" strokeWidth={0}>
					<circle cx="0" cy="-6" r="5.5" />
					<circle cx="-6" cy="2" r="5.5" />
					<circle cx="6" cy="2" r="5.5" />
					<path d="M-3 12l3-10 3 10z" />
				</g>
			)}
		</g>
	)
}

/**
 * The Golf hero: a six-card hand laid out in two rows (a matching pair stacked
 * in one column, two still face down), a ball chipped onto the green and the
 * flag waiting at the hole. No text, so it renders the same in the app and in
 * the sharing image.
 */
export const GolfHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The sun, low over the course */}
		<circle cx="226" cy="34" r="20" fill="var(--sun)" stroke="var(--ink)" strokeWidth={4} />
		{/* The green: a rounded putting green */}
		<ellipse
			cx="136"
			cy="150"
			rx="120"
			ry="24"
			fill="var(--mint)"
			stroke="var(--ink)"
			strokeWidth={4}
		/>
		{/* The hole and the flag */}
		<g stroke="var(--ink)" strokeLinejoin="round" strokeLinecap="round">
			<ellipse cx="214" cy="136" rx="14" ry="5" fill="var(--ink)" strokeWidth={3} />
			<path d="M212 136V62" strokeWidth={4} fill="none" />
			<path d="M212 62l30 11-30 11z" fill="var(--tomato)" strokeWidth={3.5} />
		</g>
		{/* The chip shot: a dashed arc from the hand onto the green */}
		<path
			d="M150 58c14-26 34-24 40 8"
			fill="none"
			stroke="var(--ink)"
			strokeWidth={3}
			strokeLinecap="round"
			strokeDasharray="2 8"
		/>
		{/* The ball, rolling up to the cup */}
		<g stroke="var(--ink)">
			<circle cx="190" cy="140" r="8" fill="#fff" strokeWidth={3.5} />
			<circle cx="187" cy="138" r="1.2" fill="var(--ink)" strokeWidth={0} />
			<circle cx="192" cy="137" r="1.2" fill="var(--ink)" strokeWidth={0} />
			<circle cx="190" cy="142" r="1.2" fill="var(--ink)" strokeWidth={0} />
		</g>
		{/* The hand: two rows of three, tilted on the table */}
		<g transform="rotate(-7 82 106)" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<CardFace x={18} y={48} pip="heart" />
			<CardBack x={62} y={48} />
			<CardFace x={106} y={48} pip="club" />
			<CardBack x={18} y={108} />
			<CardFace x={62} y={108} pip="diamond" />
			<CardFace x={106} y={108} pip="club" />
		</g>
	</svg>
)
