import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import { type GameSummary, oldestFirst } from '@/lib/game-summary'

/**
 * The blank score pad, for any game the app doesn't know: players enter a
 * score each round, and the players pick what wins and when it ends.
 */

export type WildCardPlayer = {
	id: string
	name: string
	/**
	 * One entry per round, so `scores[i]` is round i + 1. `null` is a round they
	 * sat out, like the ones before they joined; it counts as 0.
	 */
	scores: (number | null)[]
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

/** How a game ends: when someone reaches a score, after a set number of rounds, or when you say so. */
export type WildCardGoal = 'open' | 'target' | 'rounds'

export type WildCardSetup = {
	/** What's being played, like "Wingspan". Blank shows as "Wild Card". */
	title: string
	/** True when the lowest total wins. */
	lowWins: boolean
	goal: WildCardGoal
	/** The score that ends the game, when `goal` is "target". Kept when it isn't, for switching back. */
	targetScore: number
	/** How many rounds the game lasts, when `goal` is "rounds". Kept the same way. */
	roundCount: number
}

export type WildCardGame = WildCardSetup & {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** Rounds scored so far. */
	rounds: number
	players: WildCardPlayer[]
	/** True once the players called it with "End game"; "Keep playing" clears it. */
	ended?: boolean
}

/** A player with their running total, worked out from their scores (it isn't saved). */
export type ScoredWildCardPlayer = WildCardPlayer & { total: number }

export const DEFAULT_SETUP: WildCardSetup = {
	title: '',
	lowWins: false,
	goal: 'open',
	targetScore: 100,
	roundCount: 10,
}

export const MAX_TITLE_LENGTH = 40
export const MIN_TARGET_SCORE = 1
export const MAX_TARGET_SCORE = 1_000_000
export const MIN_ROUND_COUNT = 1
export const MAX_ROUND_COUNT = 100
/** Scores are whatever the game says, within reason, so a slip of the thumb gets caught. */
export const MAX_ROUND_SCORE = 1_000_000

/** The name shown for the game when the players didn't give it one. */
export const UNTITLED = 'Wild Card'

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const sumScores = (scores: (number | null)[]) =>
	scores.reduce<number>((sum, score) => sum + (score ?? 0), 0)

/** Each player with their total, in seat order. */
export const scorePlayers = (game: WildCardGame): ScoredWildCardPlayer[] =>
	game.players.map((p) => ({ ...p, total: sumScores(p.scores) }))

/** The game's own name, or "Wild Card". */
export const titleOf = (game: Pick<WildCardGame, 'title'>) => game.title.trim() || UNTITLED

const store = createGameStore<WildCardGame>({
	name: 'scoreboard-wild-card-games',
	version: STORE_VERSION,
	isFinished: (game) => isGameOver(game),
	roundsPlayed: (game) => Math.max(0, ...game.players.map((p) => p.scores.length)),
})
const { getGame, updateGame } = store

export const useWildCardStore = store.useStore
export const deleteGame = store.deleteGame

/** Throws a message to show the user if the setup isn't allowed. */
const checkSetup = (setup: WildCardSetup) => {
	if (setup.title.trim().length > MAX_TITLE_LENGTH) {
		throw new Error(`Keep the name to ${MAX_TITLE_LENGTH} characters.`)
	}
	if (
		!Number.isInteger(setup.targetScore) ||
		setup.targetScore < MIN_TARGET_SCORE ||
		setup.targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(
			`Pick a target from ${MIN_TARGET_SCORE} to ${MAX_TARGET_SCORE.toLocaleString('en-US')}.`,
		)
	}
	if (
		!Number.isInteger(setup.roundCount) ||
		setup.roundCount < MIN_ROUND_COUNT ||
		setup.roundCount > MAX_ROUND_COUNT
	) {
		throw new Error(`Pick from ${MIN_ROUND_COUNT} to ${MAX_ROUND_COUNT} rounds.`)
	}
}

const setupOf = ({ title, lowWins, goal, targetScore, roundCount }: WildCardSetup) => ({
	title: title.trim(),
	lowWins,
	goal,
	targetScore,
	roundCount,
})

/** Starts a game and returns its id; given a table (a rematch or a group), seats those players. */
export const addGame = (table: readonly Seat[] = [], setup: WildCardSetup = DEFAULT_SETUP) => {
	checkSetup(setup)
	return store.addGame({
		...setupOf(setup),
		rounds: 0,
		players: seatTable(table).map((p) => ({ ...p, scores: [] })),
	})
}

/** Starts a new game with this game's players and setup, and returns its id. */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players), game)
}

/** Why the game is over: the players ended it, the target was reached, or the last round was played. */
export const endReason = (game: WildCardGame): 'ended' | 'target' | 'rounds' | null => {
	if (game.players.length === 0 || game.rounds === 0) return null
	if (game.ended) return 'ended'
	if (game.goal === 'rounds' && game.rounds >= game.roundCount) return 'rounds'
	if (game.goal === 'target' && scorePlayers(game).some((p) => p.total >= game.targetScore)) {
		return 'target'
	}
	return null
}

export const isGameOver = (game: WildCardGame) => endReason(game) !== null

/** Once the game is over, everyone with the best total wins; ties share the win. */
export const getWinners = (game: WildCardGame): ScoredWildCardPlayer[] => {
	if (!isGameOver(game)) return []
	const players = scorePlayers(game)
	const totals = players.map((p) => p.total)
	const best = game.lowWins ? Math.min(...totals) : Math.max(...totals)
	return players.filter((p) => p.total === best)
}

/** Players with their place (1 for the lead; ties share a place), best first. */
export const rankPlayers = (game: WildCardGame) => {
	const players = scorePlayers(game).sort((a, b) =>
		game.lowWins ? a.total - b.total : b.total - a.total,
	)
	return players.map((player) => ({
		player,
		rank: players.findIndex((p) => p.total === player.total) + 1,
	}))
}

/**
 * Anyone can join, even mid-game: the rounds they missed count as 0. Their
 * first round can make up for it if the table agrees.
 */
export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is over, so nobody can join')

	const player: WildCardPlayer = {
		...newPlayer(seat, game.players),
		scores: Array<null>(game.rounds).fill(null),
	}
	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// With nobody left, the rounds go with them.
		return { ...g, rounds: players.length === 0 ? 0 : g.rounds, players }
	})
}

/**
 * Throws a message to show the user if a round's scores aren't allowed.
 * `null` is someone sitting the round out, but somebody has to have played it.
 */
const checkScores = (scores: (number | null)[], game: WildCardGame) => {
	if (scores.length !== game.players.length) throw new Error('Enter a score for every player.')
	if (scores.every((s) => s === null)) throw new Error('Enter at least one score.')
	for (const score of scores) {
		if (score === null) continue
		if (!Number.isInteger(score)) throw new Error('Scores are whole numbers.')
		if (Math.abs(score) > MAX_ROUND_SCORE) {
			throw new Error(
				`${score.toLocaleString('en-US')} looks like a typo. One round can score up to ±${MAX_ROUND_SCORE.toLocaleString('en-US')}.`,
			)
		}
	}
}

export const addRound = (scores: (number | null)[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')
	checkScores(scores, game)

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds + 1,
		players: g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] })),
	}))
}

/** Replaces the scores of round `round` (1-based); `scores` lines up with the players. */
export const editRound = (round: number, scores: (number | null)[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")
	checkScores(scores, game)

	updateGame(id, (g) => ({
		...g,
		players: g.players.map((p, i) => ({
			...p,
			scores: p.scores.map((s, r) => (r === round - 1 ? scores[i] : s)),
		})),
	}))
}

/** Removes round `round` (1-based); later rounds move up. A called game opens back up. */
export const deleteRound = (round: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds - 1,
		ended: false,
		players: g.players.map((p) => ({
			...p,
			scores: p.scores.filter((_, r) => r !== round - 1),
		})),
	}))
}

/** Calls the game now, whatever its goal: the best total wins. */
export const endGame = (id: string) => {
	const game = getGame(id)
	if (!game) return
	if (game.rounds === 0 || game.players.length === 0) {
		throw new Error('Score a round before ending the game.')
	}
	updateGame(id, (g) => ({ ...g, ended: true }))
}

/** Undoes "End game", so more rounds can be scored. */
export const keepPlaying = (id: string) => updateGame(id, (g) => ({ ...g, ended: false }))

/**
 * Changes the name, what wins and how the game ends. It may end the game
 * right away (a target someone already passed), which is the players' call.
 * Fewer rounds than are already played isn't allowed.
 */
export const setSetup = (setup: WildCardSetup, id: string) => {
	const game = getGame(id)
	if (!game) return
	checkSetup(setup)
	if (setup.goal === 'rounds' && setup.roundCount < game.rounds) {
		throw new Error(
			`${game.rounds} rounds are already played. Delete some first to play fewer.`,
		)
	}
	updateGame(id, (g) => ({ ...g, ...setupOf(setup) }))
}

/** A short label for how the game ends, like "First to 100" or "10 rounds". */
export const goalLabel = (setup: Pick<WildCardSetup, 'goal' | 'targetScore' | 'roundCount'>) =>
	setup.goal === 'target'
		? `To ${setup.targetScore.toLocaleString('en-US')}`
		: setup.goal === 'rounds'
			? `${setup.roundCount} ${setup.roundCount === 1 ? 'round' : 'rounds'}`
			: 'No limit'

/** "High wins" or "Low wins". */
export const winsLabel = (setup: Pick<WildCardSetup, 'lowWins'>) =>
	setup.lowWins ? 'Low wins' : 'High wins'

const roundsLabel = (n: number) => `${n} ${n === 1 ? 'round' : 'rounds'}`

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: WildCardGame): GameSummary => {
	const progress =
		game.rounds === 0
			? 'Not started'
			: game.goal === 'rounds'
				? `${game.rounds} of ${roundsLabel(game.roundCount)} played`
				: `${roundsLabel(game.rounds)} played`
	return {
		id: game.id,
		...gameTimes(game),
		// Only a name the players gave; unnamed games go by the pad's own name.
		...(game.title ? { title: game.title } : {}),
		lowWins: game.lowWins,
		players: scorePlayers(game).map(({ id, name, colorIndex, profileId, total }) => ({
			id,
			name,
			colorIndex,
			...profileField(profileId),
			score: total,
		})),
		winnerIds: getWinners(game).map((p) => p.id),
		progress,
	}
}

/** The setup a new game copies: the newest game's, so "New game" picks up what you play most. */
export const lastSetup = (games: Iterable<WildCardGame>): WildCardSetup => {
	const newest = [...games].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0]
	return newest ? setupOf(newest) : DEFAULT_SETUP
}

export type WildCardRecords = {
	/** The game played most often, by name, and how many times; only named games count. */
	favorite: { title: string; count: number } | null
	/** How many differently named games have been scored. */
	titles: number
	/** Rounds scored across every saved game. */
	rounds: number
}

/** The score pad's own Hall of fame records, over every saved game. */
export const getRecords = (games: Iterable<WildCardGame>): WildCardRecords => {
	const counts = new Map<string, { title: string; count: number }>()
	let rounds = 0
	// Oldest first, so the spelling a name was first used with is the one shown.
	for (const game of oldestFirst(games)) {
		rounds += game.rounds
		const title = game.title.trim()
		if (!title) continue
		const key = title.toLowerCase()
		const entry = counts.get(key) ?? { title, count: 0 }
		entry.count += 1
		counts.set(key, entry)
	}
	let favorite: WildCardRecords['favorite'] = null
	for (const entry of counts.values()) {
		if (!favorite || entry.count > favorite.count) favorite = entry
	}
	return { favorite, titles: counts.size, rounds }
}
