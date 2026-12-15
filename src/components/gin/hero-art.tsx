import type { ReactNode, SVGProps } from 'react'

type PipProps = { x: number; y: number; s?: number }

const Heart = ({ x, y, s = 1 }: PipProps) => (
	<path
		d="M0 -4c-5-7-15-2-10 6l10 11 10-11c5-8-5-13-10-6z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
	/>
)

const Spade = ({ x, y, s = 1 }: PipProps) => (
	<path
		d="M0 -13c-4 7-13 10-12 17 1 6 8 7 11 2l-3 9h8l-3-9c3 5 10 4 11-2 1-7-8-10-12-17z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--ink)"
	/>
)

const Diamond = ({ x, y, s = 1 }: PipProps) => (
	<path
		d="M0 -13l9 13-9 13-9-13z"
		transform={`translate(${x} ${y}) scale(${s})`}
		fill="var(--tomato)"
	/>
)

const Club = ({ x, y, s = 1 }: PipProps) => (
	<g transform={`translate(${x} ${y}) scale(${s})`} fill="var(--ink)">
		<circle cx="0" cy="-6" r="5.5" />
		<circle cx="-6" cy="2" r="5.5" />
		<circle cx="6" cy="2" r="5.5" />
		<path d="M-1 2h2l3 11h-8z" />
	</g>
)

/** One card in the fan, turned `angle` degrees about the hand's pivot. */
const FanCard = ({ angle, Pip }: { angle: number; Pip: (p: PipProps) => ReactNode }) => (
	<g transform={`rotate(${angle} 96 196)`}>
		<rect
			x="68"
			y="58"
			width="58"
			height="84"
			rx="9"
			fill="#fff"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>
		<Pip x={81} y={76} s={0.55} />
		<Pip x={97} y={102} s={1.15} />
	</g>
)

/**
 * The Gin Rummy hero: a hand of ten fanned out and melded, a card knocked down
 * on the discard pile, and a gin glass with an olive for going gin. No text,
 * so it renders the same in the app and in the sharing image.
 */
export const GinHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		{/* A sun-yellow burst behind the glass: the moment you go gin. */}
		<path
			d="M206 14l8 16 18-5-3 18 17 8-15 11 9 16-18 2-1 18-14-11-13 13-4-18-18 3 8-16-15-10 17-7-4-18 18 4z"
			fill="var(--sun)"
			stroke="var(--ink)"
			strokeWidth={4}
			strokeLinejoin="round"
		/>

		{/* The discard pile, face down, with the knock card slapped on it. */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
			<rect
				x="118"
				y="104"
				width="64"
				height="46"
				rx="9"
				fill="var(--grape)"
				transform="rotate(-6 150 127)"
			/>
			<rect
				x="124"
				y="96"
				width="64"
				height="46"
				rx="9"
				fill="var(--mint)"
				transform="rotate(5 156 119)"
			/>
			<path
				d="M134 108l44 22M134 130l44-22"
				strokeWidth={3}
				transform="rotate(5 156 119)"
				fill="none"
			/>
		</g>

		{/* The hand: a set of sevens' worth of suits fanned from one pivot. */}
		<FanCard angle={-30} Pip={Club} />
		<FanCard angle={-15} Pip={Diamond} />
		<FanCard angle={0} Pip={Spade} />
		<FanCard angle={15} Pip={Heart} />

		{/* The gin glass, olive and all. */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
			<path d="M182 52h58l-29 34z" fill="#fff" />
			<path d="M188 59h46l-23 27z" fill="var(--sky)" strokeWidth={0} />
			<path d="M182 52h58l-29 34z" fill="none" />
			<path d="M211 86v36" fill="none" />
			<path d="M196 124h30" fill="none" />
			<path d="M200 40l22 32" fill="none" strokeWidth={3} />
			<circle cx="216" cy="64" r="7" fill="var(--mint)" />
			<circle cx="218" cy="62" r="2.2" fill="var(--tomato)" strokeWidth={0} />
		</g>

		{/* Knock lines by the discard pile */}
		<g stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
			<path d="M188 150l12 6M184 162l14 0M140 160l-6 12" />
		</g>
	</svg>
)
