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

/**
 * The Contact hero: a letter flying off with a speech bubble and a die, for
 * game ideas, bug reports and questions alike.
 */
export const ContactHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			{/* Speed lines behind the letter */}
			<path d="M14 96h30M22 116h24M10 136h34" strokeWidth={4} />
			<g transform="rotate(-8 112 116)">
				<rect x="56" y="74" width="124" height="84" rx="8" fill="#fff" />
				<path d="M56 82l62 40 62-40" fill="none" strokeWidth={3} />
				{/* A heart seal */}
				<path
					d="M118 118c-4-6-13-2-9 5l9 9 9-9c4-7-5-11-9-5z"
					fill="var(--tomato)"
					strokeWidth={3}
				/>
			</g>
			{/* The speech bubble */}
			<path
				d="M162 14h76a12 12 0 0 1 12 12v36a12 12 0 0 1-12 12h-46l-18 16 4-16h-16a12 12 0 0 1-12-12V26a12 12 0 0 1 12-12z"
				fill="var(--sky)"
			/>
			<circle cx="180" cy="44" r="5" fill="var(--ink)" strokeWidth={0} />
			<circle cx="200" cy="44" r="5" fill="var(--ink)" strokeWidth={0} />
			<circle cx="220" cy="44" r="5" fill="var(--ink)" strokeWidth={0} />
			{/* A die tumbling along */}
			<g transform="rotate(14 222 132)">
				<rect x="198" y="108" width="48" height="48" rx="10" fill="var(--sun)" />
				<circle cx="211" cy="121" r="4.5" fill="var(--ink)" strokeWidth={0} />
				<circle cx="222" cy="132" r="4.5" fill="var(--ink)" strokeWidth={0} />
				<circle cx="233" cy="143" r="4.5" fill="var(--ink)" strokeWidth={0} />
			</g>
			<Bit x={40} y={40} r={-30} fill="var(--mint)" />
			<Bit x={134} y={30} r={20} fill="var(--grape)" />
			<Bit x={186} y={168} r={-20} fill="var(--tomato)" />
		</g>
	</svg>
)

/**
 * The How to play hero: an open rule book with a few cards and a die tumbling
 * out of it. No text, so it renders the same in the app and the sharing image.
 */
export const RuleBookArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			{/* Cards fanned behind the book */}
			<rect
				x="132"
				y="18"
				width="54"
				height="76"
				rx="8"
				fill="var(--tomato)"
				transform="rotate(16 159 56)"
			/>
			<rect
				x="104"
				y="12"
				width="54"
				height="76"
				rx="8"
				fill="var(--sky)"
				transform="rotate(-4 131 50)"
			/>
			<rect
				x="76"
				y="20"
				width="54"
				height="76"
				rx="8"
				fill="var(--sun)"
				transform="rotate(-20 103 58)"
			/>
			{/* The open book */}
			<path d="M22 84c34-10 70-8 108 8v78c-38-16-74-18-108-8z" fill="#fff" />
			<path d="M238 84c-34-10-70-8-108 8v78c38-16 74-18 108-8z" fill="#fff" />
			<path
				d="M38 104c24-5 50-3 76 6M38 122c24-5 50-3 76 6M38 140c24-5 50-3 60 2M146 110c26-9 52-11 76-6M146 128c26-9 52-11 76-6M146 146c18-6 38-8 56-6"
				fill="none"
				strokeWidth={3}
			/>
			{/* A die bouncing off the page */}
			<g transform="rotate(14 222 50)">
				<rect x="200" y="28" width="44" height="44" rx="9" fill="var(--grape)" />
				<circle cx="212" cy="40" r="3.5" fill="var(--ink)" strokeWidth={0} />
				<circle cx="222" cy="50" r="3.5" fill="var(--ink)" strokeWidth={0} />
				<circle cx="232" cy="60" r="3.5" fill="var(--ink)" strokeWidth={0} />
			</g>
			<Bit x={40} y={46} r={-24} fill="var(--mint)" />
			<Bit x={60} y={20} r={30} fill="var(--tangerine)" />
			<Bit x={196} y={14} r={-36} fill="var(--bubblegum)" />
		</g>
	</svg>
)

/** A score pad on a clipboard with a pencil, for the printable score sheets. */
export const ScoreSheetArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			{/* A card peeking out behind the pad */}
			<rect
				x="168"
				y="30"
				width="54"
				height="76"
				rx="8"
				fill="var(--tomato)"
				transform="rotate(18 195 68)"
			/>
			{/* The clipboard and its sheet */}
			<rect x="62" y="22" width="124" height="150" rx="12" fill="var(--tangerine)" />
			<rect x="74" y="40" width="100" height="122" rx="4" fill="#fff" />
			<rect x="100" y="14" width="48" height="18" rx="6" fill="var(--sun)" />
			{/* Its grid: a heading row, columns and a few scores */}
			<path d="M74 60h100M107 40v122M140 40v122" fill="none" strokeWidth={3} />
			<path d="M74 82h100M74 104h100M74 126h100M74 148h100" fill="none" strokeWidth={1.5} />
			<path
				d="M84 70l8 6M116 72h14M150 68c4-4 12-2 8 6l-8 6h10M86 94h10M118 92l6-4v12M150 90h10l-6 12"
				fill="none"
				strokeWidth={2.5}
			/>
			{/* A pencil leaning on the sheet */}
			<g transform="rotate(38 196 128)">
				<rect x="186" y="66" width="20" height="96" rx="3" fill="var(--sun)" />
				<rect x="186" y="66" width="20" height="14" rx="3" fill="var(--bubblegum)" />
				<path d="M186 162l10 22 10-22z" fill="#fff" />
				<path d="M193 177l3 7 3-7z" fill="var(--ink)" />
			</g>
			<Bit x={36} y={44} r={-24} fill="var(--mint)" />
			<Bit x={30} y={128} r={30} fill="var(--sky)" />
			<Bit x={222} y={20} r={-36} fill="var(--grape)" />
		</g>
	</svg>
)
