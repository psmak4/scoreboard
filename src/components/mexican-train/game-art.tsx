import type { SVGProps } from 'react'
import { DominoTile } from '@/components/mexican-train/domino'

/** Two dominoes, one on end and one leaning on it, for the Mexican Train home card. */
export const DominoesArt = (props: SVGProps<SVGSVGElement>) => (
	<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
		<g transform="rotate(-12 44 50)">
			<DominoTile
				x={24}
				y={8}
				size={34}
				ends={[6, 6]}
				vertical
				fill="var(--sun)"
				strokeWidth={4}
			/>
		</g>
		<g transform="rotate(14 80 56)">
			<DominoTile x={62} y={18} size={34} ends={[6, 3]} vertical strokeWidth={4} />
		</g>
	</svg>
)
