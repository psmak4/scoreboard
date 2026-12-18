import type { SVGProps } from 'react'

/**
 * The Rook bird: a black bird with a sun-yellow beak, perched on a sky oval.
 * Drawn on a 64 × 92 card with its top-left corner at (0, 0).
 */
const RookCard = () => (
	<g>
		<rect
			width="64"
			height="92"
			rx="10"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<ellipse
			cx="32"
			cy="46"
			rx="22"
			ry="32"
			fill="var(--sky)"
			stroke="var(--ink)"
			strokeWidth={3}
		/>
		<g stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round">
			{/* Legs on a branch */}
			<path d="M28 60l-2 8M34 60l1 8M16 69h32" fill="none" />
			{/* Tail */}
			<path d="M20 56l-9 9 3-12z" fill="var(--ink)" />
			{/* Body */}
			<path
				d="M18 54c0-12 8-20 18-20 6 0 8 4 8 10 0 10-10 18-20 16-4-1-6-3-6-6z"
				fill="var(--ink)"
			/>
			{/* Head */}
			<circle cx="40" cy="30" r="8" fill="var(--ink)" />
			{/* Beak */}
			<path d="M47 28l9 3-9 3z" fill="var(--sun)" />
		</g>
		{/* Eye */}
		<circle cx="42" cy="28" r="2.6" fill="#fff" />
		<circle cx="42.6" cy="28" r="1.2" fill="var(--ink)" />
		{/* Wing highlight */}
		<path
			d="M24 50c4-6 10-8 15-6"
			fill="none"
			stroke="#fff"
			strokeWidth={2}
			strokeLinecap="round"
		/>
	</g>
)

/**
 * A plain Rook suit card: a white card with its suit color in a big circle
 * and two corner bars. The four suits are red, yellow, green and black.
 * Drawn on a 64 × 92 card with its top-left corner at (0, 0).
 */
const SuitCard = ({ color }: { color: string }) => (
	<g stroke="var(--ink)" strokeLinejoin="round">
		<rect width="64" height="92" rx="10" fill="#fff" strokeWidth={4} />
		<circle cx="32" cy="46" r="17" fill={color} strokeWidth={3} />
		<rect x="9" y="9" width="10" height="16" rx="3" fill={color} strokeWidth={2.5} />
		<rect x="45" y="67" width="10" height="16" rx="3" fill={color} strokeWidth={2.5} />
	</g>
)

/** The nest: five face-down cards in a twiggy bowl. */
const Nest = () => (
	<g stroke="var(--ink)" strokeLinejoin="round" strokeLinecap="round">
		{[-16, -8, 0, 8, 16].map((r, i) => (
			<rect
				key={r}
				x="-12"
				y="-34"
				width="24"
				height="34"
				rx="4"
				fill={i % 2 ? 'var(--grape)' : 'var(--bubblegum)'}
				strokeWidth={3}
				transform={`rotate(${r})`}
			/>
		))}
		<path
			d="M-34-6c4 18 16 24 34 24s30-6 34-24c-10 4-22 6-34 6s-24-2-34-6z"
			fill="var(--tangerine)"
			strokeWidth={3.5}
		/>
		<path d="M-26 2c12 6 40 6 52 0M-22 10c10 4 34 4 44 0" fill="none" strokeWidth={2.5} />
	</g>
)

/**
 * The Rook hero: the Rook bird card in the spotlight over a fan of red,
 * yellow, green and black suit cards, with the nest of five face-down cards
 * beside it. No text, so it renders the same in the app and in the sharing image.
 */
export const RookHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<circle cx="150" cy="92" r="70" fill="var(--sun)" stroke="var(--ink)" strokeWidth={4} />
		{/* The fan of suits, behind the bird */}
		{(
			[
				['var(--tomato)', -30],
				['var(--sun)', -15],
				['var(--mint)', 15],
				['var(--ink)', 30],
			] as const
		).map(([color, angle]) => (
			<g key={color} transform={`translate(118 32) rotate(${angle} 32 170)`}>
				<SuitCard color={color} />
			</g>
		))}
		<g transform="translate(117 38) scale(1.1)">
			<RookCard />
		</g>
		<g transform="translate(48 148) scale(1.2)">
			<Nest />
		</g>
		{/* Sparkle around the bird */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M86 34l-12-8M80 56h-14M98 16l-6-12" />
		</g>
	</svg>
)

/** The Rook bird card over a red suit card: the Rook game art. */
export const RookArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g transform="translate(22 8) scale(0.8) rotate(-12 32 92)">
			<SuitCard color="var(--tomato)" />
		</g>
		<g transform="translate(46 6) scale(0.8) rotate(10 32 92)">
			<RookCard />
		</g>
	</svg>
)
