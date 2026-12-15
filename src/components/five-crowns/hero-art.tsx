import type { SVGProps } from 'react'

type Suit = 'star' | 'heart' | 'club' | 'spade' | 'diamond'

/** One suit pip, centered on 0,0 and about 24 units tall. */
export const SuitPip = ({ suit, fill }: { suit: Suit; fill: string }) => {
	switch (suit) {
		case 'star':
			return (
				<path
					d="M0 -13l3.8 8 8.7 1-6.4 6 1.7 8.6L0 6.4l-7.8 4.2 1.7-8.6-6.4-6 8.7-1z"
					fill={fill}
					strokeWidth={2.5}
				/>
			)
		case 'heart':
			return (
				<path
					d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
					fill={fill}
					strokeWidth={2.5}
				/>
			)
		case 'diamond':
			return <path d="M0 -12l8 12-8 12-8-12z" fill={fill} strokeWidth={2.5} />
		case 'club':
			return (
				<g fill={fill} strokeWidth={0}>
					<circle cx="0" cy="-6" r="5.5" />
					<circle cx="-6" cy="2" r="5.5" />
					<circle cx="6" cy="2" r="5.5" />
					<path d="M-3 12l3-10 3 10z" />
				</g>
			)
		case 'spade':
			return (
				<g fill={fill} strokeWidth={0}>
					<path d="M0 -12c-4 6-13 10-11 17 1.5 5 8 5 11 1 3 4 9.5 4 11-1 2-7-7-11-11-17z" />
					<path d="M-3 12l3-9 3 9z" />
				</g>
			)
	}
}

/** The five suits, each in its own color, as they appear on the hero's card fan. */
const FAN: { suit: Suit; fill: string; angle: number }[] = [
	{ suit: 'club', fill: 'var(--mint)', angle: -32 },
	{ suit: 'diamond', fill: 'var(--sky)', angle: -16 },
	{ suit: 'star', fill: 'var(--grape)', angle: 0 },
	{ suit: 'heart', fill: 'var(--tomato)', angle: 16 },
	{ suit: 'spade', fill: 'var(--ink)', angle: 32 },
]

/**
 * The Five Crowns hero: a fan of five cards, one for each suit (stars
 * included), under a big crown with five points. No text, so it renders
 * the same in the app and in the sharing image.
 */
export const FiveCrownsHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* Sparkles around the crown */}
		<g fill="#fff" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round">
			<path d="M34 34l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
			<path d="M226 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
			<path d="M232 96l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" />
		</g>
		{/* The fan of cards, pivoting from below the table edge */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			{FAN.map(({ suit, fill, angle }) => (
				<g key={suit} transform={`rotate(${angle} 130 250)`}>
					<rect x="106" y="86" width="48" height="68" rx="8" fill="#fff" />
					<g transform="translate(130 122) scale(1.15)">
						<SuitPip suit={suit} fill={fill} />
					</g>
				</g>
			))}
		</g>
		{/* The crown: five points, each tipped with a gem */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			<path
				d="M70 92L62 36l26 26 14-34 14 26L130 16l14 38 14-26 14 34 26-26-8 56z"
				fill="var(--tangerine)"
			/>
			<rect x="68" y="88" width="124" height="18" rx="6" fill="var(--tomato)" />
			<circle cx="62" cy="34" r="6" fill="var(--bubblegum)" strokeWidth={3} />
			<circle cx="102" cy="26" r="6" fill="var(--sky)" strokeWidth={3} />
			<circle cx="130" cy="14" r="7" fill="#fff" strokeWidth={3} />
			<circle cx="158" cy="26" r="6" fill="var(--mint)" strokeWidth={3} />
			<circle cx="198" cy="34" r="6" fill="var(--grape)" strokeWidth={3} />
			<circle cx="104" cy="97" r="4" fill="#fff" strokeWidth={2.5} />
			<circle cx="130" cy="97" r="4" fill="#fff" strokeWidth={2.5} />
			<circle cx="156" cy="97" r="4" fill="#fff" strokeWidth={2.5} />
		</g>
	</svg>
)

/** The home page card art: a heart card and a star card, the front one wearing a crown. */
export const FiveCrownsCardArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<g transform="rotate(-12 51 84)">
				<rect x="26" y="26" width="46" height="60" rx="8" fill="#fff" />
				<g transform="translate(49 56)">
					<SuitPip suit="heart" fill="var(--tomato)" />
				</g>
			</g>
			<g transform="rotate(8 69 80)">
				<rect x="48" y="28" width="46" height="60" rx="8" fill="#fff" />
				<g transform="translate(71 60)">
					<SuitPip suit="star" fill="var(--sky)" />
				</g>
				<path
					d="M55 34l-3-22 10 9 9-13 9 13 10-9-3 22z"
					fill="var(--tangerine)"
					strokeWidth={3.5}
				/>
			</g>
		</g>
	</svg>
)
