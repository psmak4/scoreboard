import type { SVGProps } from 'react'

export const TrophyIcon = (props: SVGProps<SVGSVGElement>) => (
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth={2.4}
		strokeLinecap="round"
		strokeLinejoin="round"
		aria-hidden="true"
		{...props}
	>
		<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
		<path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
	</svg>
)

/** A little fanned hand of cards, used as the Nertz game art. */
export const CardFan = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="22"
				y="14"
				width="46"
				height="66"
				rx="8"
				fill="#fff"
				transform="rotate(-18 45 80)"
			/>
			<rect
				x="37"
				y="10"
				width="46"
				height="66"
				rx="8"
				fill="var(--sun)"
				transform="rotate(-2 60 76)"
			/>
			<rect
				x="52"
				y="14"
				width="46"
				height="66"
				rx="8"
				fill="#fff"
				transform="rotate(16 75 80)"
			/>
		</g>
		<path
			d="M80 40c-4-5-11-1-7 5l7 8 7-8c4-6-3-10-7-5z"
			fill="var(--tomato)"
			stroke="var(--ink)"
			strokeWidth={2.5}
			transform="rotate(16 75 80)"
		/>
	</svg>
)

/** Two stacked cards with a big 10, used as the Phase 10 game art. */
export const PhaseTenCards = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="30"
				y="12"
				width="50"
				height="70"
				rx="8"
				fill="var(--sky)"
				transform="rotate(-14 55 82)"
			/>
			<rect
				x="46"
				y="12"
				width="50"
				height="70"
				rx="8"
				fill="#fff"
				transform="rotate(10 71 82)"
			/>
		</g>
		<text
			x="71"
			y="58"
			textAnchor="middle"
			fontFamily="'Lilita One', sans-serif"
			fontSize="30"
			fill="var(--ink)"
			transform="rotate(10 71 82)"
		>
			10
		</text>
	</svg>
)

/** A card with a golf flag on it, used as the Golf game art. */
export const GolfFlagCard = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="26"
				y="14"
				width="50"
				height="70"
				rx="8"
				fill="var(--mint)"
				transform="rotate(-12 51 84)"
			/>
			<rect
				x="44"
				y="10"
				width="50"
				height="70"
				rx="8"
				fill="#fff"
				transform="rotate(8 69 80)"
			/>
		</g>
		<g
			transform="rotate(8 69 80)"
			stroke="var(--ink)"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<ellipse cx="69" cy="64" rx="15" ry="5" fill="var(--mint)" strokeWidth={3} />
			<path d="M66 64V26" strokeWidth={3.5} />
			<path d="M66 26l17 7-17 7z" fill="var(--tomato)" strokeWidth={3} />
		</g>
	</svg>
)

/** A cribbage board with pegs and a card behind it, used as the Cribbage game art. */
export const CribbageBoardArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="44"
				y="8"
				width="46"
				height="66"
				rx="8"
				fill="#fff"
				transform="rotate(14 67 74)"
			/>
			<rect
				x="14"
				y="40"
				width="96"
				height="34"
				rx="12"
				fill="var(--tangerine)"
				transform="rotate(-8 62 57)"
			/>
		</g>
		<g transform="rotate(-8 62 57)" fill="var(--ink)">
			{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
				<g key={i}>
					<circle cx={26 + i * 9} cy="51" r="2" />
					<circle cx={26 + i * 9} cy="63" r="2" />
				</g>
			))}
		</g>
		<g transform="rotate(-8 62 57)" stroke="var(--ink)" strokeWidth={2.5}>
			<rect x="49" y="35" width="7" height="17" rx="3.5" fill="var(--tomato)" />
			<rect x="76" y="47" width="7" height="17" rx="3.5" fill="var(--sky)" />
		</g>
	</svg>
)

/** Two cards with a big spade on top, used as the Spades game art. */
export const SpadeCards = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="28"
				y="14"
				width="50"
				height="70"
				rx="8"
				fill="var(--tomato)"
				transform="rotate(-12 53 84)"
			/>
			<rect
				x="44"
				y="10"
				width="50"
				height="70"
				rx="8"
				fill="#fff"
				transform="rotate(8 69 80)"
			/>
		</g>
		<g
			transform="rotate(8 69 80)"
			stroke="var(--ink)"
			strokeWidth={3}
			strokeLinejoin="round"
			fill="var(--ink)"
		>
			<path d="M69 26c-6 9-17 14-17 23 0 6 5 9 10 9 3 0 5-1 6-3-1 5-3 8-6 10h14c-3-2-5-5-6-10 1 2 3 3 6 3 5 0 10-3 10-9 0-9-11-14-17-23z" />
		</g>
	</svg>
)

/** A card with a heart on it and the queen of spades behind, used as the Hearts game art. */
export const HeartsCards = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="26"
				y="14"
				width="50"
				height="70"
				rx="8"
				fill="var(--sky)"
				transform="rotate(-12 51 84)"
			/>
			<rect
				x="44"
				y="10"
				width="50"
				height="70"
				rx="8"
				fill="#fff"
				transform="rotate(8 69 80)"
			/>
		</g>
		<path
			d="M0 -13c-4 7-13 10-13 17 0 6 7 8 11 3l-3 8h10l-3-8c4 5 11 3 11-3 0-7-9-10-13-17z"
			transform="rotate(-12 51 84) translate(42 40) scale(0.8)"
			fill="var(--ink)"
		/>
		<path
			d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
			transform="rotate(8 69 80) translate(69 42) scale(1.3)"
			fill="var(--tomato)"
			stroke="var(--ink)"
			strokeWidth={2}
			strokeLinejoin="round"
		/>
	</svg>
)
