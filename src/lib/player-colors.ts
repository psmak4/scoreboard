/**
 * Each player gets a color when they join (saved as `colorIndex`), so they can
 * spot their own tile across the table and it never shifts. All of these keep ink text above 4.5:1 contrast.
 */
const PLAYER_COLORS = [
	'var(--tomato)',
	'var(--sun)',
	'var(--mint)',
	'var(--sky)',
	'var(--grape)',
	'var(--tangerine)',
	'var(--bubblegum)',
] as const

export const PLAYER_COLOR_COUNT = PLAYER_COLORS.length

export const playerColor = (colorIndex: number) => PLAYER_COLORS[colorIndex % PLAYER_COLORS.length]

/** Ranks by total, highest first; tied players share a rank (1, 2, 2, 4). */
export const rankByTotal = <T extends { total: number }>(players: T[]) => {
	const sorted = [...players].sort((a, b) => b.total - a.total)
	return sorted.map((player) => ({
		player,
		rank: sorted.findIndex((p) => p.total === player.total) + 1,
	}))
}

export const ordinal = (n: number) => {
	const suffixes = ['th', 'st', 'nd', 'rd']
	const v = n % 100
	return n + (suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0])
}

/** Ranks by total, lowest first (for games where low score wins); ties share a rank. */
export const rankByLowestTotal = <T extends { total: number }>(players: T[]) => {
	const sorted = [...players].sort((a, b) => a.total - b.total)
	return sorted.map((player) => ({
		player,
		rank: sorted.findIndex((p) => p.total === player.total) + 1,
	}))
}

/** "Ann", "Ann & Bob", "Ann, Bob & Cy" */
export const joinNames = (names: string[]) =>
	names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`
