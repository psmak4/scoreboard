import type { RoundGameConfig } from '@/lib/round-games'
import type { SVGProps } from 'react'

type Params = SVGProps<SVGSVGElement> & { config: RoundGameConfig }

/** Two stacked cards, or a Rummikub-style tile, with the game's label on top. */
const GameArt = ({ config, ...props }: Params) => {
	const { shape, label, fill } = config.art

	if (shape === 'tile') {
		return (
			<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
				<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
					<rect
						x="24"
						y="24"
						width="42"
						height="56"
						rx="8"
						fill="var(--sun)"
						transform="rotate(-12 45 80)"
					/>
					<rect
						x="50"
						y="16"
						width="46"
						height="60"
						rx="8"
						fill={fill}
						transform="rotate(8 73 76)"
					/>
				</g>
				<text
					x="73"
					y="55"
					textAnchor="middle"
					fontFamily="'Lilita One', sans-serif"
					fontSize="28"
					fill="var(--tomato)"
					stroke="var(--ink)"
					strokeWidth={1.5}
					transform="rotate(8 73 76)"
				>
					{label}
				</text>
				<circle cx="73" cy="66" r="4" fill="var(--ink)" transform="rotate(8 73 76)" />
			</svg>
		)
	}

	return (
		<svg viewBox="0 0 120 96" aria-hidden="true" {...props}>
			<g stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round">
				<rect
					x="28"
					y="12"
					width="50"
					height="70"
					rx="8"
					fill="#fff"
					transform="rotate(-14 53 82)"
				/>
				<rect
					x="46"
					y="12"
					width="50"
					height="70"
					rx="8"
					fill={fill}
					transform="rotate(10 71 82)"
				/>
			</g>
			<text
				x="71"
				y="57"
				textAnchor="middle"
				fontFamily="'Lilita One', sans-serif"
				fontSize={label.length > 2 ? 22 : 28}
				fill="var(--ink)"
				transform="rotate(10 71 82)"
			>
				{label}
			</text>
		</svg>
	)
}

export default GameArt
