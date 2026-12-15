import type { ReactNode, SVGProps } from 'react'

/** A card in the fan, rotated about its bottom center so the fan opens from one point. */
const FanCard = ({
	angle,
	fill,
	corner = false,
	children,
}: {
	angle: number
	fill: string
	/** Shrink the symbol into the top-left corner, the part the next card leaves showing. */
	corner?: boolean
	children?: ReactNode
}) => (
	<g transform={`rotate(${angle} 120 186)`}>
		<rect
			x="88"
			y="62"
			width="64"
			height="96"
			rx="10"
			fill={fill}
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<rect
			x="96"
			y="70"
			width="48"
			height="80"
			rx="6"
			fill="none"
			stroke="#fff"
			strokeWidth={3}
		/>
		<g transform={corner ? 'translate(108 92) scale(0.62) translate(-120 -110)' : undefined}>
			{children}
		</g>
	</g>
)

/**
 * The Uno hero: a fanned hand of action cards with a Wild on top, and a speech
 * bubble shouting about the last card. No text, so it renders the same in the
 * app and in the sharing image.
 */
export const UnoHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* The fanned hand */}
		<FanCard angle={-36} fill="var(--mint)" corner>
			{/* Reverse: two arrows chasing each other */}
			<g
				fill="none"
				stroke="var(--ink)"
				strokeWidth={4}
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<path d="M106 104c0-10 8-16 18-14M118 84l7 6-7 6" />
				<path d="M134 116c0 10-8 16-18 14M122 136l-7-6 7-6" />
			</g>
		</FanCard>
		<FanCard angle={-14} fill="var(--sky)" corner>
			{/* Skip: a circle with a slash */}
			<circle cx="120" cy="110" r="15" fill="#fff" stroke="var(--ink)" strokeWidth={4} />
			<path d="M110 120l20-20" stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
		</FanCard>
		<FanCard angle={8} fill="var(--tomato)" corner>
			{/* Draw Two: two little cards */}
			<g stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round">
				<rect x="104" y="92" width="20" height="28" rx="4" fill="#fff" />
				<rect x="116" y="102" width="20" height="28" rx="4" fill="var(--sun)" />
			</g>
		</FanCard>
		<FanCard angle={30} fill="var(--ink)">
			{/* Wild: a four-color pinwheel */}
			<g stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round">
				<path d="M120 110V92a18 18 0 0 1 18 18z" fill="var(--tomato)" />
				<path d="M120 110h18a18 18 0 0 1-18 18z" fill="var(--sun)" />
				<path d="M120 110v18a18 18 0 0 1-18-18z" fill="var(--mint)" />
				<path d="M120 110h-18a18 18 0 0 1 18-18z" fill="var(--sky)" />
			</g>
		</FanCard>
		{/* The shout: a speech bubble with one card and a bang */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<path
				d="M196 8h46a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12h-26l-14 14 2-14h-8a12 12 0 0 1-12-12V20a12 12 0 0 1 12-12z"
				fill="#fff"
			/>
			<rect
				x="198"
				y="18"
				width="22"
				height="32"
				rx="4"
				fill="var(--tomato)"
				transform="rotate(-10 209 34)"
			/>
		</g>
		<g fill="var(--ink)">
			<rect x="230" y="18" width="8" height="22" rx="4" />
			<circle cx="234" cy="48" r="4.5" />
		</g>
		{/* Motion ticks by the fan */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M12 70l14 8M8 92h16M14 114l12-6" />
		</g>
	</svg>
)
