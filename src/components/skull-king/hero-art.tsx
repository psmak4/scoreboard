import type { ReactNode, SVGProps } from 'react'

/** A grinning skull in a gold crown, centered on 0,0 and about 80 units tall. */
const CrownedSkull = () => (
	<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
		{/* Crown */}
		<path d="M-30 -14l-6-30 18 14 18-24 18 24 18-14-6 30z" fill="var(--sun)" />
		<circle cx="-36" cy="-46" r="5" fill="var(--tomato)" strokeWidth={3} />
		<circle cx="0" cy="-56" r="5.5" fill="var(--sky)" strokeWidth={3} />
		<circle cx="36" cy="-46" r="5" fill="var(--mint)" strokeWidth={3} />
		{/* Skull */}
		<path
			d="M-32 -12c0-22 64-22 64 0v14c0 8-6 12-12 13v13h-40V15c-6-1-12-5-12-13z"
			fill="#fff"
		/>
		<ellipse cx="-13" cy="0" rx="8" ry="9" fill="var(--ink)" />
		<ellipse cx="13" cy="0" rx="8" ry="9" fill="var(--ink)" />
		<path d="M0 8l-5 9h10z" fill="var(--ink)" strokeWidth={2.5} />
		<path d="M-12 28v-8M-4 28v-8M4 28v-8M12 28v-8" strokeWidth={3} />
	</g>
)

/** One playing card, top-left at 0,0, 48 × 68. */
const Card = ({ fill, children }: { fill: string; children?: ReactNode }) => (
	<g>
		<rect width="48" height="68" rx="8" fill={fill} />
		{children}
	</g>
)

/**
 * The Skull King hero: a crowned skull over crossed cutlasses, between a
 * sea-green card and a black Jolly Roger card. No text, so it renders the
 * same in the app and in the sharing image.
 */
export const SkullKingHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* Sparkles */}
		<g fill="#fff" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round">
			<path d="M30 30l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
			<path d="M232 26l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
		</g>
		{/* Cards behind */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<g transform="translate(22 92) rotate(-18 24 34)">
				<Card fill="var(--mint)">
					{/* A wave */}
					<path
						d="M8 40c6-8 10-8 16 0s10 8 16 0"
						fill="none"
						strokeWidth={4}
						strokeLinecap="round"
					/>
					<path
						d="M8 26c6-8 10-8 16 0s10 8 16 0"
						fill="none"
						strokeWidth={4}
						strokeLinecap="round"
					/>
				</Card>
			</g>
			<g transform="translate(190 92) rotate(18 24 34)">
				<Card fill="var(--ink)">
					{/* Crossbones */}
					<path
						d="M12 22l24 24M36 22L12 46"
						stroke="#fff"
						strokeWidth={6}
						strokeLinecap="round"
					/>
					<g fill="#fff" strokeWidth={0}>
						<circle cx="10" cy="20" r="4" />
						<circle cx="38" cy="20" r="4" />
						<circle cx="10" cy="48" r="4" />
						<circle cx="38" cy="48" r="4" />
					</g>
				</Card>
			</g>
		</g>
		{/* Crossed cutlasses */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			<g transform="rotate(-38 130 120)">
				<path d="M126 40h8v100h-8z" fill="#e8ecf4" />
				<path d="M116 140h28v8h-28z" fill="var(--tangerine)" />
				<path d="M126 148h8v18h-8z" fill="var(--tomato)" />
			</g>
			<g transform="rotate(38 130 120)">
				<path d="M126 40h8v100h-8z" fill="#e8ecf4" />
				<path d="M116 140h28v8h-28z" fill="var(--tangerine)" />
				<path d="M126 148h8v18h-8z" fill="var(--tomato)" />
			</g>
		</g>
		<g transform="translate(130 92)">
			<CrownedSkull />
		</g>
	</svg>
)

/** The home page card art: the crowned skull on a grape card, a sea-green card behind. */
export const SkullKingCardArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<g transform="rotate(-12 40 84)">
				<rect x="18" y="24" width="46" height="62" rx="8" fill="var(--mint)" />
				<path
					d="M27 56c5-7 9-7 14 0s9 7 14 0"
					fill="none"
					strokeWidth={4}
					strokeLinecap="round"
				/>
			</g>
			<g transform="rotate(8 72 80)">
				<rect x="48" y="22" width="50" height="66" rx="8" fill="var(--grape)" />
			</g>
		</g>
		<g transform="translate(74 60) scale(0.5) rotate(8)">
			<CrownedSkull />
		</g>
	</svg>
)
