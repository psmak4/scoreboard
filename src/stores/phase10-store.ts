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
import type { CardDeck } from '@/lib/card-count'

/** The ten phases, in order, as printed on the official Mattel rules. */
export const PHASES = [
	'2 sets of 3',
	'1 set of 3 + 1 run of 4',
	'1 set of 4 + 1 run of 4',
	'1 run of 7',
	'1 run of 8',
	'1 run of 9',
	'2 sets of 4',
	'7 cards of 1 color',
	'1 set of 5 + 1 set of 2',
	'1 set of 5 + 1 set of 3',
] as const

export const PHASE_COUNT = PHASES.length

/** One player's hand: the penalty points left in their hand, and whether they made their phase. */
export type Phase10Result = {
	points: number
	completed: boolean
}

export type Phase10Player = {
	id: string
	name: string
	/**
	 * One entry per round of the game, so `results[i]` is round i + 1. A player
	 * who joined mid-game has `null` for the rounds before they joined.
	 */
	results: (Phase10Result | null)[]
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type Phase10Game = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	rounds: number
	players: Phase10Player[]
	/**
	 * When players finish phase 10 in the same hand with the same lowest total,
	 * they replay phase 10 and the first to go out wins. This is that player.
	 */
	tiebreakWinnerId: string | null
}

/**
 * Cards left in hand cost 5 (1–9), 10 (10–12), 15 (Skip) or 25 (Wild), so a
 * hand's points are always a multiple of 5. A hand holds 10 cards when the
 * round ends, and the deck has 8 Wilds and 4 Skips, so the worst is 8 Wilds
 * and 2 Skips: 230.
 */
export const POINTS_STEP = 5
export const MAX_ROUND_POINTS = 230

/** The deck for tapping out a hand: 1–12 eight times each, 4 Skips, 8 Wilds. */
export const PHASE10_DECK: CardDeck = {
	kinds: [
		...Array.from({ length: 12 }, (_, i) => ({
			id: String(i + 1),
			label: String(i + 1),
			points: i < 9 ? 5 : 10,
			copies: 8,
		})),
		{ id: 'skip', label: 'Skip', points: 15, copies: 4, highlight: true },
		{ id: 'wild', label: 'Wild', points: 25, copies: 8, highlight: true },
	],
	maxCards: 10,
}

/** Bump this and add a `migrate` whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<Phase10Game>({
	name: 'scoreboard-phase10-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.rounds,
})
const { getGame, saveGame } = store

export const usePhase10Store = store.useStore
export const deleteGame = store.deleteGame

/* ---------- Derived values ---------- */

export const totalPoints = (player: Phase10Player) =>
	player.results.reduce((sum, r) => sum + (r?.points ?? 0), 0)

/** How many phases the player has made, counting only the first `rounds` rounds. */
export const phasesDone = (player: Phase10Player, rounds = player.results.length) =>
	Math.min(PHASE_COUNT, player.results.slice(0, rounds).filter((r) => r?.completed).length)

/** The phase the player is working on (1–10), or 10 once they've made it. */
export const currentPhase = (player: Phase10Player, rounds?: number) =>
	Math.min(PHASE_COUNT, phasesDone(player, rounds) + 1)

export const hasFinished = (player: Phase10Player) => phasesDone(player) >= PHASE_COUNT

export type Phase10Outcome =
	| { status: 'playing' }
	/** Finishers tied on the lowest total; they replay phase 10. */
	| { status: 'tied'; tied: Phase10Player[] }
	| { status: 'won'; winner: Phase10Player; viaTiebreak: boolean }

/**
 * The game ends at the end of the hand in which anyone makes phase 10. Of the
 * players who made it, the lowest total wins. If those totals tie, the tied
 * players replay phase 10 and the first one to go out wins.
 */
export const getOutcome = (game: Phase10Game): Phase10Outcome => {
	const finishers = game.players.filter(hasFinished)
	if (finishers.length === 0) return { status: 'playing' }

	const lowest = Math.min(...finishers.map(totalPoints))
	const leaders = finishers.filter((p) => totalPoints(p) === lowest)
	if (leaders.length === 1) return { status: 'won', winner: leaders[0], viaTiebreak: false }

	const tiebreakWinner = leaders.find((p) => p.id === game.tiebreakWinnerId)
	if (tiebreakWinner) return { status: 'won', winner: tiebreakWinner, viaTiebreak: true }
	return { status: 'tied', tied: leaders }
}

export const isGameOver = (game: Phase10Game) => getOutcome(game).status !== 'playing'

/**
 * Ranks players: more phases made is better, then fewer points. Players level
 * on both share a rank (1, 2, 2, 4); a game's winner is always ranked first.
 */
export const rankPlayers = (game: Phase10Game) => {
	const outcome = getOutcome(game)
	const winnerId = outcome.status === 'won' ? outcome.winner.id : null
	const key = (p: Phase10Player) => ({
		won: p.id === winnerId ? 1 : 0,
		done: phasesDone(p),
		points: totalPoints(p),
	})
	const compare = (a: Phase10Player, b: Phase10Player) => {
		const ka = key(a)
		const kb = key(b)
		return kb.won - ka.won || kb.done - ka.done || ka.points - kb.points
	}
	const sorted = [...game.players].sort(compare)
	return sorted.map((player) => ({
		player,
		rank: sorted.findIndex((p) => compare(p, player) === 0) + 1,
	}))
}

/* ---------- Updates ---------- */

/**
 * Throws a message to show the user if the game's rounds don't add up: once
 * anyone makes phase 10 the game is over, so that has to be the last round.
 */
const validateGame = (game: Phase10Game) => {
	for (const player of game.players) {
		if (!hasFinished(player)) continue
		const finishedInRound = player.results.findIndex(
			(_, i) => phasesDone(player, i + 1) >= PHASE_COUNT,
		)
		if (finishedInRound + 1 < game.rounds) {
			throw new Error(
				`That has ${player.name} making phase 10 in round ${finishedInRound + 1}, which would have ended the game. Delete the rounds after it first.`,
			)
		}
	}
}

/** Clears a tiebreak result that no longer applies after the rounds changed. */
const withTiebreakChecked = (game: Phase10Game): Phase10Game => {
	if (game.tiebreakWinnerId === null) return game
	const outcome = getOutcome({ ...game, tiebreakWinnerId: null })
	const stillTied =
		outcome.status === 'tied' && outcome.tied.some((p) => p.id === game.tiebreakWinnerId)
	return stillTied ? game : { ...game, tiebreakWinnerId: null }
}

/** Runs `update` on a copy of the game, checks it, and saves the result. */
const updateGame = (id: string, update: (game: Phase10Game) => Phase10Game) =>
	store.updateGame(id, (game) => {
		const updated = withTiebreakChecked(update(game))
		validateGame(updated)
		return updated
	})

/** Starts a game; given a table (for a rematch), seats those players with their colors. */
export const addGame = (table: readonly Seat[] = []) =>
	store.addGame({
		rounds: 0,
		players: seatTable(table).map((p) => ({ ...p, results: [] })),
		tiebreakWinnerId: null,
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players))
}

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't join")

	const player: Phase10Player = {
		...newPlayer(seat, game.players),
		// They sat out every round played before they joined, and start on phase 1.
		results: Array<null>(game.rounds).fill(null),
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// Drop rounds nobody left at the table played (all of them, if no one is left).
		const keep = Array.from({ length: g.rounds }, (_, i) =>
			players.some((p) => p.results[i] !== null && p.results[i] !== undefined),
		)
		return {
			...g,
			rounds: keep.filter(Boolean).length,
			players: players.map((p) => ({
				...p,
				results: p.results.filter((_, i) => keep[i]),
			})),
		}
	})
}

/**
 * Throws a message to show the user if the round couldn't have happened. A
 * round ends the moment one player goes out, which takes making your phase
 * first; everyone else still holds at least one card.
 */
const validateResults = (results: Phase10Result[]) => {
	if (results.some((r) => !Number.isInteger(r.points))) {
		throw new Error('Enter whole-number points for every player.')
	}
	if (results.some((r) => r.points < 0 || r.points > MAX_ROUND_POINTS)) {
		throw new Error(
			`Points must be between 0 and ${MAX_ROUND_POINTS} (8 Wilds and 2 Skips left in hand).`,
		)
	}
	if (results.some((r) => r.points % POINTS_STEP !== 0)) {
		throw new Error('Points come in fives: 5 per 1–9, 10 per 10–12, 15 per Skip, 25 per Wild.')
	}
	// Playing alone, there's nobody else to check against.
	if (results.length < 2) return
	const out = results.filter((r) => r.points === 0)
	if (out.length === 0) {
		throw new Error('The round ends when someone goes out. Give them 0 points.')
	}
	if (out.length > 1) {
		throw new Error(
			'Only one player can go out, so only one can score 0. Everyone else has cards left.',
		)
	}
	if (!out[0].completed) {
		throw new Error('Whoever went out (0 points) must have made their phase first.')
	}
}

/** Scores the next round. `results` lines up with the game's players. */
export const addRound = (results: Phase10Result[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')
	if (results.length !== game.players.length) {
		throw new Error('Enter points for every player.')
	}
	validateResults(results)

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds + 1,
		players: g.players.map((p, i) => ({ ...p, results: [...p.results, results[i]] })),
	}))
}

/**
 * Replaces round `round` (1-based). `results` lines up with the players; a
 * `null` keeps a player's entry blank (they sat that round out).
 */
export const editRound = (round: number, results: (Phase10Result | null)[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")
	if (results.length !== game.players.length || results.every((r) => r === null)) {
		throw new Error('Enter points for at least one player.')
	}
	validateResults(results.filter((r): r is Phase10Result => r !== null))

	updateGame(id, (g) => ({
		...g,
		players: g.players.map((p, i) => ({
			...p,
			results: p.results.map((r, idx) => (idx === round - 1 ? results[i] : r)),
		})),
	}))
}

/** Removes round `round` (1-based) from the game; later rounds move up. */
export const deleteRound = (round: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds - 1,
		players: g.players.map((p) => ({
			...p,
			results: p.results.filter((_, idx) => idx !== round - 1),
		})),
	}))
}

/** Records who went out first when tied players replayed phase 10 (or `null` to undo it). */
export const setTiebreakWinner = (playerId: string | null, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (playerId !== null) {
		const outcome = getOutcome({ ...game, tiebreakWinnerId: null })
		if (outcome.status !== 'tied' || !outcome.tied.some((p) => p.id === playerId)) {
			throw new Error('Only a player tied for the win can win the replay.')
		}
	}

	saveGame({ ...game, tiebreakWinnerId: playerId })
}

/* ---------- Landing page ---------- */

/**
 * The landing page's view of a game. Standings follow `rankPlayers` (phase
 * first, then fewest points), each player's total is their points and their
 * note is the phase they're on.
 */
export const summarizeGame = (game: Phase10Game): GameSummary => {
	const outcome = getOutcome(game)
	return {
		id: game.id,
		...gameTimes(game),
		players: rankPlayers(game).map(({ player, rank }) => ({
			id: player.id,
			name: player.name,
			colorIndex: player.colorIndex,
			...profileField(player.profileId),
			score: totalPoints(player),
			rank,
			note: hasFinished(player) ? 'Made 10' : `Phase ${currentPhase(player)}`,
		})),
		winnerIds: outcome.status === 'won' ? [outcome.winner.id] : [],
		progress:
			outcome.status === 'tied'
				? 'Tied at phase 10'
				: game.rounds === 0
					? 'Not started'
					: `Round ${game.rounds} played`,
	}
}

export type Phase10Record = { name: string; colorIndex: number; value: number }

/**
 * Phase 10's own Hall of fame records over finished games: the fewest hands
 * anyone took to win, and the fewest points anyone won with. Ties go to the
 * earlier game.
 */
export const phase10Records = (games: Iterable<Phase10Game>) => {
	let fastest: Phase10Record | null = null
	let lowestWin: Phase10Record | null = null
	for (const game of oldestFirst(games)) {
		const outcome = getOutcome(game)
		if (outcome.status !== 'won') continue
		const { name, colorIndex } = outcome.winner
		const points = totalPoints(outcome.winner)
		if (!fastest || game.rounds < fastest.value) {
			fastest = { name, colorIndex, value: game.rounds }
		}
		if (!lowestWin || points < lowestWin.value) {
			lowestWin = { name, colorIndex, value: points }
		}
	}
	return { fastest, lowestWin }
}
