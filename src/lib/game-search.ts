import type { GameEntry } from '@/lib/games'

/** Lowercase letters and digits only, so "skipbo", "Skip Bo" and "Skip-Bo" all match. */
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '')

/** True when the search matches a game's name or one of its other names. An empty search matches all. */
export const matchesSearch = (game: Pick<GameEntry, 'name' | 'aliases'>, query: string) => {
	const needle = normalize(query)
	if (!needle) return true
	return [game.name, ...game.aliases].some((name) => normalize(name).includes(needle))
}
