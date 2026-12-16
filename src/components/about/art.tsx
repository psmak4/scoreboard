import type { SVGProps } from 'react'

/** A scrap of confetti. */
const Bit = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
	<rect
		x={x - 5}
		y={y - 3}
		width={10}
		height={6}
		rx={2}
		fill={fill}
		stroke="var(--ink)"
		strokeWidth={2}
		transform={`rotate(${r} ${x} ${y})`}
	/>
)

/** A phone showing the standings as colored bars. */
const Phone = ({ x, y }: { x: number; y: number }) => (
	<g transform={`translate(${x} ${y})`}>
		<rect width="80" height="130" rx="14" fill="var(--ink)" />
		<rect x="8" y="12" width="64" height="106" rx="6" fill="#fff" strokeWidth={0} />
		<rect x="14" y="22" width="52" height="14" rx="4" fill="var(--tomato)" strokeWidth={2.5} />
		<rect x="14" y="44" width="42" height="14" rx="4" fill="var(--sky)" strokeWidth={2.5} />
		<rect x="14" y="66" width="34" height="14" rx="4" fill="var(--mint)" strokeWidth={2.5} />
		<rect x="14" y="88" width="24" height="14" rx="4" fill="var(--grape)" strokeWidth={2.5} />
	</g>
)

/**
 * The About hero: the old way (tally marks on the back of an envelope, a
 * stubby pencil) beside the new one (the standings on a phone, a crown on
 * top). No text, so it renders the same in the app and the sharing image.
 */
export const AboutHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			{/* The envelope, tally marks and all */}
			<g transform="rotate(-10 82 108)">
				<rect x="18" y="64" width="128" height="86" rx="8" fill="#fff" />
				<path d="M18 72l64 40 64-40" fill="none" strokeWidth={3} />
				<path
					d="M30 122v20M37 122v20M44 122v20M51 122v20M26 138l30-12M68 122v20M75 122v20M82 122v20"
					strokeWidth={3}
				/>
				<path d="M100 124c6-6 14-4 12 3s-8 6-7 12M105 146h.5" fill="none" strokeWidth={3} />
			</g>
			{/* The pencil, nearly worn down */}
			<g transform="rotate(38 120 40)">
				<rect x="96" y="32" width="46" height="16" rx="3" fill="var(--tangerine)" />
				<rect x="90" y="32" width="10" height="16" rx="3" fill="var(--bubblegum)" />
				<path d="M142 32l16 8-16 8z" fill="var(--butter)" />
				<path d="M152 37l6 3-6 3z" fill="var(--ink)" strokeWidth={2} />
			</g>
			<Phone x={166} y={44} />
			{/* The winner's crown */}
			<path
				d="M182 40l-5-24 15 11 11-19 11 19 15-11-5 24z"
				fill="var(--tangerine)"
				transform="rotate(8 206 28)"
			/>
			<Bit x={160} y={22} r={-20} fill="var(--tomato)" />
			<Bit x={250} y={60} r={30} fill="var(--mint)" />
			<Bit x={246} y={14} r={-40} fill="var(--sky)" />
			<Bit x={154} y={110} r={20} fill="var(--grape)" />
		</g>
	</svg>
)

/**
 * The Privacy & terms hero: the phone again, with a big padlock in front of
 * it. Your scores stay put.
 */
export const PrivacyHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			<g transform="rotate(-8 106 106)">
				<Phone x={66} y={40} />
			</g>
			{/* The padlock */}
			<path d="M150 96V76a30 30 0 0 1 60 0v20" fill="none" strokeWidth={14} />
			<path d="M150 96V76a30 30 0 0 1 60 0v20" fill="none" stroke="#fff" strokeWidth={4} />
			<rect x="134" y="92" width="92" height="76" rx="14" fill="var(--sun)" />
			<circle cx="180" cy="122" r="9" fill="var(--ink)" />
			<path d="M180 126v18" strokeWidth={8} />
			<Bit x={238} y={40} r={30} fill="var(--tomato)" />
			<Bit x={46} y={30} r={-30} fill="var(--mint)" />
			<Bit x={36} y={150} r={20} fill="var(--sky)" />
		</g>
	</svg>
)
