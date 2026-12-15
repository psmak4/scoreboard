import type { SVGProps } from 'react'
import { DominoTile } from '@/components/mexican-train/domino'

/** The little train marker that sits on the public (Mexican) train. */
const TrainMarker = ({ x, y }: { x: number; y: number }) => (
	<g
		transform={`translate(${x} ${y})`}
		stroke="var(--ink)"
		strokeWidth={3}
		strokeLinejoin="round"
		strokeLinecap="round"
	>
		{/* Smokestack and a puff of smoke */}
		<path d="M10 -2v-10h8v10" fill="var(--ink)" />
		<circle cx="20" cy="-22" r="5" fill="#fff" />
		<circle cx="30" cy="-30" r="3.5" fill="#fff" />
		{/* Boiler, cab and roof */}
		<rect x="0" y="0" width="34" height="20" rx="5" fill="var(--sky)" />
		<rect x="30" y="-14" width="22" height="34" rx="4" fill="var(--grape)" />
		<rect x="27" y="-19" width="28" height="7" rx="3" fill="var(--ink)" />
		<rect x="35" y="-8" width="12" height="10" rx="2" fill="#fff" />
		{/* Cowcatcher */}
		<path d="M0 20l-8 8h12z" fill="var(--sun)" />
		{/* Wheels */}
		<circle cx="10" cy="24" r="7" fill="var(--sun)" />
		<circle cx="40" cy="24" r="7" fill="var(--sun)" />
	</g>
)

/**
 * The Mexican Train hero: the station hub with the round's engine double in
 * the middle, trains of dominoes running out from it (each end matching the
 * last), and the little train marker riding the public train. No text, so it
 * renders the same in the app and in the sharing image.
 */
export const MexicanTrainHeroArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 260 180" aria-hidden="true" {...props}>
		<g transform="translate(-6 0)">
			{/* The station hub */}
			<circle cx="58" cy="92" r="44" fill="var(--mint)" stroke="var(--ink)" strokeWidth={4} />
			{/* A train heading up and right */}
			<g transform="rotate(-28 58 92)">
				<DominoTile x={108} y={81} size={22} ends={[6, 3]} />
				<DominoTile x={156} y={81} size={22} ends={[3, 5]} />
			</g>
			{/* A train heading down and right */}
			<g transform="rotate(28 58 92)">
				<DominoTile x={108} y={81} size={22} ends={[6, 2]} />
				<DominoTile x={156} y={81} size={22} ends={[2, 2]} />
			</g>
			{/* The public train, straight out, with the marker riding at its end */}
			<DominoTile x={108} y={81} size={22} ends={[6, 1]} />
			<DominoTile x={156} y={81} size={22} ends={[1, 4]} />
			<TrainMarker x={206} y={70} />
			{/* The engine double, standing in the hub */}
			<g transform="rotate(-8 58 92)">
				<DominoTile x={41} y={60} size={34} ends={[6, 6]} vertical strokeWidth={3.5} />
			</g>
		</g>
	</svg>
)
