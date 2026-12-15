import type { SVGProps } from 'react'

/** A heart centered on (x, y); s = 1 is about 24 wide and 22 tall. */
const Heart = ({
	x,
	y,
	s = 1,
	fill = 'var(--tomato)',
}: {
	x: number
	y: number
	s?: number
	fill?: string
}) => (
	<path
		d="M0 9C-4 5-12 0-12-6c0-4 3-7 6-7 3 0 5 2 6 4 1-2 3-4 6-4 3 0 6 3 6 7 0 6-8 11-12 15z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill={fill}
		stroke="var(--ink)"
		strokeWidth={2.5 / s}
		strokeLinejoin="round"
	/>
)

/** The woven basket ("canasta" is Spanish for basket), drawn with its rim at y = top. */
const Basket = ({
	x,
	top,
	width,
	height,
}: {
	x: number
	top: number
	width: number
	height: number
}) => {
	const inset = width * 0.1
	const body = `M${x} ${top}h${width}l-${inset} ${height}h-${width - 2 * inset}z`
	const rows = [0.33, 0.66].map((f) => top + height * f)
	const cols = [0.2, 0.4, 0.6, 0.8].map((f) => x + width * f)
	return (
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			<path d={body} fill="var(--tangerine)" />
			{rows.map((y) => (
				<path
					key={y}
					d={`M${x + inset * ((y - top) / height)} ${y}H${x + width - inset * ((y - top) / height)}`}
					strokeWidth={3}
				/>
			))}
			{cols.map((cx) => (
				<path
					key={cx}
					d={`M${cx} ${top}L${cx + (x + width / 2 - cx) * 0.2} ${top + height}`}
					strokeWidth={3}
				/>
			))}
			<rect
				x={x - 6}
				y={top - 8}
				width={width + 12}
				height={16}
				rx={8}
				fill="var(--butter)"
			/>
		</g>
	)
}

/**
 * The Canasta hero: a basket (a "canasta") overflowing with a fan of melded
 * cards, a red three tossed in front for its bonus, and a wild card sparkling
 * on top. No text, so it renders the same in the app and in the sharing image.
 */
export const CanastaHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<circle cx="130" cy="88" r="72" fill="var(--sun)" stroke="var(--ink)" strokeWidth={4} />
		{/* Seven cards of a canasta, fanned out of the basket */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			{[-36, -24, -12, 0, 12, 24, 36].map((angle, i) => (
				<rect
					key={angle}
					x="104"
					y="22"
					width="52"
					height="74"
					rx="8"
					fill={i === 3 ? '#fff' : i % 2 ? 'var(--sky)' : '#fff'}
					transform={`rotate(${angle} 130 128)`}
				/>
			))}
		</g>
		{/* Pips on the front card */}
		<Heart x={130} y={48} s={0.9} />
		<Heart x={116} y={34} s={0.45} />
		<Heart x={144} y={84} s={0.45} />
		{/* The wild card's sparkle */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M206 20v18M197 29h18" />
			<path d="M48 40v12M42 46h12" />
		</g>
		<Basket x={66} top={104} width={128} height={64} />
		{/* A red three tossed in front for its 100 bonus */}
		<g transform="rotate(16 212 132)">
			<rect
				x="188"
				y="98"
				width="48"
				height="68"
				rx="8"
				fill="#fff"
				stroke="var(--ink)"
				strokeWidth={4}
			/>
			<Heart x={212} y={112} s={0.55} />
			<Heart x={212} y={132} s={0.55} />
			<Heart x={212} y={152} s={0.55} />
		</g>
		{/* A joker card on the other side */}
		<g transform="rotate(-18 44 136)">
			<rect
				x="22"
				y="104"
				width="46"
				height="66"
				rx="8"
				fill="var(--grape)"
				stroke="var(--ink)"
				strokeWidth={4}
			/>
			<path
				d="M45 118l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"
				fill="var(--sun)"
				stroke="var(--ink)"
				strokeWidth={3}
				strokeLinejoin="round"
			/>
		</g>
	</svg>
)

/** The home page card picture: three cards peeking out of a little basket. */
export const CanastaBasketArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			{[-22, 0, 22].map((angle, i) => (
				<rect
					key={angle}
					x="44"
					y="6"
					width="32"
					height="46"
					rx="6"
					fill={i === 1 ? '#fff' : 'var(--sky)'}
					transform={`rotate(${angle} 60 64)`}
				/>
			))}
		</g>
		<Heart x={60} y={24} s={0.6} />
		<Basket x={24} top={52} width={72} height={38} />
	</svg>
)
