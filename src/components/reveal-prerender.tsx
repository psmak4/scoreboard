import { useEffect } from 'react'
import { revealPrerender } from '@/lib/prerender'

/**
 * Shows a prerendered page body that was held back while the app filled in
 * this device's saved games (see lib/prerender.ts). Rendered beside each page
 * and its error screens, so it mounts in the same commit as whatever they show.
 */
const RevealPrerender = () => {
	useEffect(revealPrerender, [])
	return null
}

export default RevealPrerender
