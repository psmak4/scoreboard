import { v4 as uuidv4 } from 'uuid'
import { createGameStore, newPlayer } from '@/lib/game-store'
import type { GameSummary } from '@/lib/game-summary'
import {
	ROUND_GAMES,
	scoreRound,
	type RoundEntry,
	type RoundGameConfig,
	type RoundGameKey,
} from '@/lib/round-games'

export type RoundPlayer = {
	id: string
	name: string
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
}

export type RoundGame = {
	id: string
	createdAt: Date
	players: RoundPlayer[]
	/** Every hand scored so far, in order, as it was entered. */
	rounds: RoundEntry[]
	/** The target score, or the number of hands for games that end after a set count. */
	goal: number
}

/** A player with their per-hand scores and total, worked out from the hands entered. */
export type ScoredPlayer = RoundPlayer & {
	/** One per hand; null where they hadn't joined yet. */
	scores: (number | null)[]
	total: number
	/** Hands they won (went out or scored). */
	handsWon: number
}

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const makeStore = (key: RoundGameKey) =>
	createGameStore<RoundGame>({ name: `scoreboard-${key}-games`, version: STORE_VERSION })

const STORES = Object.fromEntries(ROUND_GAMES.map((c) => [c.key, makeStore(c.key)])) as Record<
	RoundGameKey,
	ReturnType<typeof makeStore>
>

/** The store hook for one game: `const useStore = roundGameStore(UNO)`. */
export const roundGameStore = (config: RoundGameConfig) => STORES[config.key].useStore

const getGame = (config: RoundGameConfig, id: string) => STORES[config.key].getGame(id)

const updateGame = (config: RoundGameConfig, id: string, update: (game: RoundGame) => RoundGame) =>
	STORES[config.key].updateGame(id, update)

/** Starts a game and returns its id; given a table (for a rematch), seats those players. */
export const addGame = (
	config: RoundGameConfig,
	table: readonly { name: string; colorIndex: number }[] = [],
) =>
	STORES[config.key].addGame({
		players: table
			.slice(0, config.maxPlayers)
			.map(({ name, colorIndex }) => ({ id: uuidv4(), name, colorIndex })),
		rounds: [],
		goal: config.goal.default,
	})

export const deleteGame = (config: RoundGameConfig, id: string) => STORES[config.key].deleteGame(id)

/** Everyone's per-hand scores and totals, in seat order. */
export const scorePlayers = (config: RoundGameConfig, game: RoundGame): ScoredPlayer[] => {
	const perRound = game.rounds.map((r) => scoreRound(config, r))
	return game.players.map((player) => {
		const scores = perRound.map((s) => s[player.id] ?? null)
		return {
			...player,
			scores,
			total: scores.reduce<number>((sum, s) => sum + (s ?? 0), 0),
			handsWon: game.rounds.filter((r) => r.winnerId === player.id).length,
		}
	})
}

/**
 * Who has won, or an empty list while play goes on.
 * Target games: once anyone reaches the target, the outright highest total
 * wins; a tie for the lead keeps play going. Set-length games: after the last
 * hand, everyone with the highest total wins.
 */
export const getWinners = (config: RoundGameConfig, game: RoundGame): ScoredPlayer[] => {
	const players = scorePlayers(config, game)
	if (players.length === 0 || game.rounds.length === 0) return []

	const highest = Math.max(...players.map((p) => p.total))
	const leaders = players.filter((p) => p.total === highest)

	if (config.goal.kind === 'rounds') {
		return game.rounds.length >= game.goal ? leaders : []
	}
	return highest >= game.goal && leaders.length === 1 ? leaders : []
}

/** True when someone has reached the target but the lead is tied. */
export const isTiedAtTarget = (config: RoundGameConfig, game: RoundGame) => {
	if (config.goal.kind !== 'target') return false
	const players = scorePlayers(config, game)
	return players.some((p) => p.total >= game.goal) && getWinners(config, game).length === 0
}

export const isGameOver = (config: RoundGameConfig, game: RoundGame) =>
	getWinners(config, game).length > 0

export const addPlayer = (config: RoundGameConfig, name: string, id: string) => {
	const game = getGame(config, id)
	if (!game) return
	if (isGameOver(config, game)) throw new Error('This game is already over')

	if (game.players.length >= config.maxPlayers) {
		throw new Error(`${config.name} is for at most ${config.maxPlayers} players.`)
	}
	// In a set-length game, someone who skipped hands would be behind for good,
	// and in Gin Rummy the two players are fixed; either way, join before hand 1.
	if (game.rounds.length > 0 && (config.goal.kind === 'rounds' || config.maxPlayers === 2)) {
		throw new Error(`Players can only join before the first ${config.handWord} is scored.`)
	}

	const player: RoundPlayer = newPlayer(name, game.players)

	updateGame(config, id, (g) => ({ ...g, players: [...g.players, player] }))
}

/** True when players can still be added to this game. */
export const canAddPlayer = (config: RoundGameConfig, game: RoundGame) =>
	!isGameOver(config, game) &&
	game.players.length < config.maxPlayers &&
	(game.rounds.length === 0 || (config.goal.kind === 'target' && config.maxPlayers > 2))

/**
 * Removes a player along with their numbers in every hand. Hands they won go
 * too, since nobody else went out in them.
 */
export const deletePlayer = (config: RoundGameConfig, playerId: string, id: string) => {
	const game = getGame(config, id)
	if (!game) return
	if (isGameOver(config, game)) throw new Error("The game is over, so players can't be removed")

	updateGame(config, id, (g) => ({
		...g,
		players: g.players.filter((p) => p.id !== playerId),
		rounds: g.rounds
			.filter((r) => r.winnerId !== playerId)
			.map((r) => {
				const points = { ...r.points }
				delete points[playerId]
				return { ...r, points }
			}),
	}))
}

/** Checks a hand against the game's rules; throws a message to show the user. */
const validateRound = (config: RoundGameConfig, round: RoundEntry, game: RoundGame) => {
	if (game.players.length < config.minPlayers) {
		throw new Error(`Add at least ${config.minPlayers} players first.`)
	}
	if (!game.players.some((p) => p.id === round.winnerId)) {
		throw new Error(config.entry === 'single' ? 'Pick who scored.' : 'Pick who went out.')
	}

	const values = Object.values(round.points)
	if (values.some((v) => !Number.isInteger(v))) {
		throw new Error('Enter whole numbers only.')
	}
	if (values.some((v) => v < 0 || v > config.maxPoints)) {
		throw new Error(`Each number must be between 0 and ${config.maxPoints}.`)
	}

	if (config.entry === 'single') {
		if ((round.points[round.winnerId] ?? 0) < 1) {
			throw new Error('Enter the points they scored.')
		}
	}
	if (config.entry === 'zero-sum') {
		const winnerCount = round.points[round.winnerId] ?? 0
		const lower = game.players.find(
			(p) => p.id !== round.winnerId && (round.points[p.id] ?? 0) < winnerCount,
		)
		if (lower) {
			throw new Error(
				`${lower.name} has fewer tiles left, so they win the ${config.handWord}.`,
			)
		}
	}
}

/** Keeps only the numbers this kind of hand uses, so stray fields don't linger. */
const cleanRound = (config: RoundGameConfig, round: RoundEntry, game: RoundGame): RoundEntry => {
	const points: Record<string, number> = {}
	for (const p of game.players) {
		// Gin Rummy keeps the loser in with 0, so they still count as dealt in.
		if (config.entry === 'single' && p.id !== round.winnerId) {
			points[p.id] = 0
			continue
		}
		if (config.entry === 'collect' && p.id === round.winnerId) continue
		points[p.id] = round.points[p.id] ?? 0
	}
	return {
		winnerId: round.winnerId,
		points,
		...(config.canDouble && round.doubled ? { doubled: true } : {}),
	}
}

export const addRound = (config: RoundGameConfig, round: RoundEntry, id: string) => {
	const game = getGame(config, id)
	if (!game) return
	if (isGameOver(config, game)) throw new Error('This game is already over')

	const cleaned = cleanRound(config, round, game)
	validateRound(config, cleaned, game)

	updateGame(config, id, (g) => ({ ...g, rounds: [...g.rounds, cleaned] }))
}

/** Replaces hand `index` (1-based). Players who weren't in it stay out of it. */
export const editRound = (
	config: RoundGameConfig,
	index: number,
	round: RoundEntry,
	id: string,
) => {
	const game = getGame(config, id)
	if (!game) return
	const existing = game.rounds[index - 1]
	if (!existing) throw new Error(`That ${config.handWord} doesn't exist`)

	// Only the players who were in the original hand.
	const inHand = new Set([existing.winnerId, ...Object.keys(existing.points)])
	const players = game.players.filter((p) => inHand.has(p.id))
	const scoped = { ...game, players }

	const cleaned = cleanRound(config, round, scoped)
	validateRound(config, cleaned, scoped)

	updateGame(config, id, (g) => ({
		...g,
		rounds: g.rounds.map((r, i) => (i === index - 1 ? cleaned : r)),
	}))
}

/** Removes hand `index` (1-based); later hands move up. */
export const deleteRound = (config: RoundGameConfig, index: number, id: string) => {
	const game = getGame(config, id)
	if (!game) return
	if (!game.rounds[index - 1]) throw new Error(`That ${config.handWord} doesn't exist`)

	updateGame(config, id, (g) => ({ ...g, rounds: g.rounds.filter((_, i) => i !== index - 1) }))
}

/** Players who were dealt into hand `index` (1-based), in seat order. */
export const playersInRound = (game: RoundGame, index: number) => {
	const round = game.rounds[index - 1]
	if (!round) return []
	const inHand = new Set([round.winnerId, ...Object.keys(round.points)])
	return game.players.filter((p) => inHand.has(p.id))
}

export const setGoal = (config: RoundGameConfig, goal: number, id: string) => {
	const game = getGame(config, id)
	if (!game) return

	const { min, max, kind } = config.goal
	if (!Number.isInteger(goal) || goal < min || goal > max) {
		throw new Error(`Enter a whole number from ${min} to ${max}.`)
	}
	if (kind === 'rounds' && goal < game.rounds.length) {
		throw new Error(
			`${game.rounds.length} ${config.handWord}s are already played. Delete some first to play fewer.`,
		)
	}

	updateGame(config, id, (g) => ({ ...g, goal }))
}

/** How far along a game is, like "3 hands · to 500" or "2 of 4 rounds played". */
export const progressLabel = (config: RoundGameConfig, game: RoundGame) => {
	const played = game.rounds.length
	if (config.goal.kind === 'rounds') {
		return played === 0
			? `${game.goal} ${config.handWord}s · Not started`
			: `${played} of ${game.goal} ${config.handWord}s played`
	}
	if (played === 0) return `To ${game.goal} · Not started`
	if (isTiedAtTarget(config, game)) return `Tied after ${config.handWord} ${played}`
	return `${played} ${played === 1 ? config.handWord : `${config.handWord}s`} · to ${game.goal}`
}

/** One saved game as the landing page sees it. */
export const summarizeGame = (config: RoundGameConfig, game: RoundGame): GameSummary => ({
	id: game.id,
	createdAt: game.createdAt,
	players: scorePlayers(config, game).map(({ id, name, colorIndex, total }) => ({
		id,
		name,
		colorIndex,
		score: total,
	})),
	winnerIds: getWinners(config, game).map((p) => p.id),
	progress: progressLabel(config, game),
})
