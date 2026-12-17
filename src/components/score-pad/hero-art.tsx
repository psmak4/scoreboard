import type { SVGProps } from 'react'

/** Tally marks: four strokes and a slash through them, at (x, y). */
const Tally = ({ x, y, count = 5 }: { x: number; y: number; count?: number }) => (
	<g strokeWidth={3} strokeLinecap="round" fill="none">
		{Array.from({ length: Math.min(count, 4) }, (_, i) => (
			<path key={i} d={`M${x + i * 7} ${y}v16`} />
		))}
		{count >= 5 && <path d={`M${x - 4} ${y + 13}l29-10`} />}
	</g>
)

/** A pencil lying at an angle, tip down-left. */
const Pencil = ({ transform }: { transform: string }) => (
	<g transform={transform} stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
		<rect x="0" y="0" width="86" height="16" rx="3" fill="var(--sun)" />
		<rect x="86" y="0" width="14" height="16" rx="3" fill="var(--bubblegum)" />
		<path d="M0 0L-18 8 0 16z" fill="var(--butter)" />
		<path d="M-12 5.3L-18 8l6 2.7z" fill="var(--ink)" strokeWidth={2} />
		<path d="M0 8h86" strokeWidth={2} fill="none" opacity="0.5" />
	</g>
)

/**
 * The "Any other game" hero: a score pad with player columns and tally marks,
 * a pencil, and a die, a card and a game piece around it, since it scores
 * anything. No text, so it renders the same in the app and in the sharing image.
 */
export const ScorePadHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* A playing card, tucked behind the pad */}
		<g transform="rotate(-16 44 70)" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect x="20" y="36" width="50" height="70" rx="8" fill="#fff" />
			<path
				d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
				transform="translate(45 70)"
				fill="var(--tomato)"
				strokeWidth={2.8}
			/>
		</g>
		{/* The pad */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect x="62" y="20" width="132" height="150" rx="10" fill="#fff" />
			<rect x="62" y="20" width="132" height="22" rx="10" fill="var(--sky)" />
			<path d="M62 34h132" />
		</g>
		{/* The binding rings */}
		<g fill="var(--butter)" stroke="var(--ink)" strokeWidth={3}>
			{[84, 106, 128, 150, 172].map((x) => (
				<circle key={x} cx={x} cy="20" r="5" />
			))}
		</g>
		{/* Column headers: one color dot per player */}
		<g stroke="var(--ink)" strokeWidth={3}>
			<circle cx="92" cy="58" r="7" fill="var(--tomato)" />
			<circle cx="128" cy="58" r="7" fill="var(--mint)" />
			<circle cx="164" cy="58" r="7" fill="var(--grape)" />
		</g>
		{/* Ruled lines and column dividers */}
		<g stroke="var(--ink)" strokeWidth={2} opacity="0.25">
			<path d="M70 72h116M70 96h116M70 120h116M70 144h116" />
			<path d="M110 48v112M146 48v112" />
		</g>
		{/* Scores so far, as tally marks */}
		<g stroke="var(--ink)">
			<Tally x={80} y={77} />
			<Tally x={116} y={77} count={3} />
			<Tally x={152} y={77} />
			<Tally x={80} y={101} count={2} />
			<Tally x={116} y={101} />
			<Tally x={152} y={101} count={4} />
			<Tally x={116} y={125} count={1} />
		</g>
		{/* The leader, circled */}
		<ellipse
			cx="128"
			cy="133"
			rx="15"
			ry="11"
			fill="none"
			stroke="var(--tomato)"
			strokeWidth={3}
			strokeLinecap="round"
			strokeDasharray="60 8"
		/>
		{/* A die */}
		<g
			transform="rotate(14 222 138)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		>
			<rect x="198" y="114" width="48" height="48" rx="10" fill="var(--grape)" />
			<g fill="#fff" strokeWidth={0}>
				<circle cx="210" cy="126" r="4.5" />
				<circle cx="222" cy="138" r="4.5" />
				<circle cx="234" cy="150" r="4.5" />
			</g>
		</g>
		{/* A game piece */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<path d="M214 100l-12 0 5-24h14l5 24z" fill="var(--tangerine)" />
			<circle cx="214" cy="66" r="11" fill="var(--tangerine)" />
		</g>
		<Pencil transform="rotate(-38 40 160) translate(32 150)" />
	</svg>
)

/** The small art on the home page tile and the Games menu: a pad, a pencil and a die. */
export const ScorePadArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="30"
				y="8"
				width="54"
				height="76"
				rx="8"
				fill="#fff"
				transform="rotate(-6 57 46)"
			/>
		</g>
		<g transform="rotate(-6 57 46)" stroke="var(--ink)">
			<path d="M30 22h54" strokeWidth={4} />
			<path d="M38 36h38M38 50h38M38 64h38" strokeWidth={2} opacity="0.3" />
			<path
				d="M40 30v10M46 30v10M52 30v10M37 38l18-6"
				strokeWidth={3}
				strokeLinecap="round"
			/>
			<path d="M40 44v10M46 44v10" strokeWidth={3} strokeLinecap="round" />
		</g>
		<g transform="rotate(16 92 70)" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect x="76" y="54" width="32" height="32" rx="7" fill="var(--grape)" />
			<g fill="#fff" strokeWidth={0}>
				<circle cx="85" cy="63" r="3.2" />
				<circle cx="99" cy="77" r="3.2" />
			</g>
		</g>
		<g
			transform="rotate(-50 30 80)"
			stroke="var(--ink)"
			strokeWidth={3.5}
			strokeLinejoin="round"
		>
			<rect x="22" y="74" width="46" height="11" rx="2" fill="var(--sun)" />
			<path d="M22 74l-11 5.5 11 5.5z" fill="var(--butter)" />
		</g>
	</svg>
)
