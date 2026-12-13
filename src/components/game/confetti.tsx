import type { CSSProperties } from 'react'

const COLORS = ['var(--tomato)', 'var(--sun)', 'var(--mint)', 'var(--sky)', 'var(--grape)', '#fff']

// Fixed layout so the burst looks the same each time and renders the same on every pass.
const PIECES = Array.from({ length: 28 }, (_, i) => {
	const seed = (i * 37) % 100
	return {
		left: `${(i * 53) % 100}%`,
		delay: `${(seed % 7) * 70}ms`,
		drift: `${((i * 29) % 80) - 40}px`,
		spin: `${(i % 2 ? 1 : -1) * (240 + seed * 3)}deg`,
		color: COLORS[i % COLORS.length],
		round: i % 3 === 0,
		width: 8 + (i % 3) * 3,
	}
})

/** A one-shot confetti burst that falls from the top of its positioned parent. */
const Confetti = () => (
	<div
		aria-hidden="true"
		className="pointer-events-none absolute inset-x-0 -top-4 h-0 overflow-visible"
	>
		{PIECES.map((p, i) => (
			<span
				key={i}
				className="animate-confetti absolute top-0 border-2 border-ink"
				style={
					{
						left: p.left,
						width: p.width,
						height: p.round ? p.width : p.width * 1.6,
						borderRadius: p.round ? '999px' : '2px',
						background: p.color,
						animationDelay: p.delay,
						'--drift': p.drift,
						'--spin': p.spin,
					} as CSSProperties
				}
			/>
		))}
	</div>
)

export default Confetti
