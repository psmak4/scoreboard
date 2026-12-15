import { GIN } from '@/lib/round-games'
import { getWinners, ginFinalTally, scorePlayers, type RoundGame } from '@/stores/round-game-store'

export type GinRivalry = {
	/** The two players, the one with more wins first. */
	names: [string, string]
	wins: [number, number]
}

export type GinStats = {
	/** Finished games where the loser never scored. */
	shutouts: number
	/** The pair who have finished the most games against each other. */
	rivalry: GinRivalry | null
}

/**
 * Gin Rummy's own Hall of fame records. Players are matched across games by
 * name, ignoring case, like the rest of the stats, and shown as last spelled.
 */
export const computeGinStats = (games: Iterable<RoundGame>): GinStats => {
	let shutouts = 0
	const pairs = new Map<string, { names: Map<string, string>; wins: Map<string, number> }>()

	// Oldest first, so each name ends up spelled the way it was last entered.
	const oldestFirst = [...games].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
	for (const game of oldestFirst) {
		const winners = getWinners(GIN, game)
		if (winners.length !== 1 || game.players.length !== 2) continue

		const players = scorePlayers(GIN, game)
		if (ginFinalTally(players, winners[0].id).shutout) shutouts += 1

		const keys = players.map((p) => p.name.trim().toLowerCase())
		const pairKey = [...keys].sort().join('\u0000')
		const pair = pairs.get(pairKey) ?? {
			names: new Map(),
			wins: new Map(keys.map((k) => [k, 0])),
		}
		players.forEach((p, i) => pair.names.set(keys[i], p.name))
		const winnerKey = winners[0].name.trim().toLowerCase()
		pair.wins.set(winnerKey, (pair.wins.get(winnerKey) ?? 0) + 1)
		pairs.set(pairKey, pair)
	}

	let rivalry: GinRivalry | null = null
	let mostGames = 0
	for (const pair of pairs.values()) {
		const [a, b] = [...pair.wins.entries()].sort((x, y) => y[1] - x[1])
		const total = a[1] + b[1]
		if (total > mostGames) {
			mostGames = total
			rivalry = {
				names: [pair.names.get(a[0])!, pair.names.get(b[0])!],
				wins: [a[1], b[1]],
			}
		}
	}

	return { shutouts, rivalry }
}
