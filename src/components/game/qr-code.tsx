import { encode } from 'uqr'

/**
 * A QR code for `value`, drawn as one SVG path in the current text color, with
 * a white quiet zone. Encoded during render, so it prerenders and prints with
 * no network.
 */
const QrCode = ({
	value,
	label,
	className,
}: {
	value: string
	label: string
	className?: string
}) => {
	const { data, size } = encode(value, { ecc: 'M', border: 2 })
	let path = ''
	data.forEach((row, y) =>
		row.forEach((dark, x) => {
			if (dark) path += `M${x} ${y}h1v1h-1z`
		}),
	)
	return (
		<svg
			viewBox={`0 0 ${size} ${size}`}
			shapeRendering="crispEdges"
			role="img"
			aria-label={label}
			className={className}
		>
			<rect width={size} height={size} fill="#fff" />
			<path d={path} fill="currentColor" />
		</svg>
	)
}

export default QrCode
