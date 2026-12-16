import { execSync } from 'node:child_process'

/**
 * The version shown in the footer: the build's date and commit, like
 * "2026.12.16 · 47c206b". Netlify gives the commit as COMMIT_REF; a local
 * build asks git. Worked out once, so the app build and the prerender
 * (seo-plugin.ts) print the same thing and the page hydrates cleanly.
 */
const commit = () => {
	const fromNetlify = process.env.COMMIT_REF
	if (fromNetlify) return fromNetlify.slice(0, 7)
	try {
		return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
			.toString()
			.trim()
	} catch {
		return ''
	}
}

const date = new Date().toISOString().slice(0, 10).replace(/-/g, '.')
const sha = commit()

export const APP_VERSION = sha ? `${date} · ${sha}` : date

/** Vite `define` entries for the app's build-time constants (see src/lib/build-info.ts). */
export const buildDefines = () => ({ __APP_VERSION__: JSON.stringify(APP_VERSION) })
