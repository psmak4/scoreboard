import type { CardDeck } from '@/lib/card-count'
import { worstHand } from '@/lib/card-count'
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

export type SkyjoPlayer = {
	id: string
	name: string
	/**
	 * The cards left in their grid each round, added up as counted at the
	 * table (`hands[i]` is round i + 1). Saved as entered: a doubled score is
	 * worked out from these and who ended the round, never stored.
	 */
	hands: number[]
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type SkyjoGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** How many rounds have been scored so far. */
	rounds: number
	/**
	 * Who ended each round by turning over their last card first
	 * (`enders[i]` is round i + 1), or null when nobody was picked.
	 */
	enders: (string | null)[]
	players: SkyjoPlayer[]
	/** The game ends after the round where anyone reaches this. */
	targetScore: number
	/**
	 * Standard rule: whoever ends the round doubles their points unless they
	 * have the round's lowest score outright (and only when it's above 0).
	 */
	doubleEnder: boolean
}

export type SkyjoSetup = Pick<SkyjoGame, 'targetScore' | 'doubleEnder'>

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 8

export const DEFAULT_TARGET_SCORE = 100
export const MIN_TARGET_SCORE = 25
export const MAX_TARGET_SCORE = 1000

export const DEFAULT_SETUP: SkyjoSetup = {
	targetScore: DEFAULT_TARGET_SCORE,
	doubleEnder: true,
}

/** Everyone plays a grid of 12 cards: three rows of four columns. */
export const GRID_CARDS = 12

/**
 * The 150-card deck: five −2s, ten −1s, fifteen 0s and ten of every card from
 * 1 to 12. Tapping a grid's cards can't use more copies than this, and the
 * limits below come from it.
 */
export const skyjoDeck = (maxCards = GRID_CARDS): CardDeck => ({
	kinds: [
		{ id: '-2', label: '−2', points: -2, copies: 5 },
		{ id: '-1', label: '−1', points: -1, copies: 10 },
		{ id: '0', label: '0', points: 0, copies: 15 },
		...Array.from({ length: 12 }, (_, i) => ({
			id: String(i + 1),
			label: String(i + 1),
			points: i + 1,
			copies: 10,
		})),
	],
	maxCards,
})

/**
 * The lowest grid there is. All five −2s and seven −1s would be −17, but
 * then one column has to be three −1s, and a matching column is cleared to 0.
 * The best you can do is swap a −1 for a 0: −16.
 */
export const MIN_HAND = -16

/**
 * The highest: eight 12s and four 11s (140). Twelve 12s would clear as
 * matching columns, so the 11s keep every column mixed.
 */
export const MAX_HAND = 140

/** Every minus card in the deck, so the most a whole table can be under 0 in one round. */
export const DECK_MINUS_POINTS = -20

/**
 * The most a whole table can score in one round before doubling: everyone's
 * grid filled with the deck's highest cards. Cleared columns only bring it down.
 */
export const maxTableTotal = (players: number) => worstHand(skyjoDeck(players * GRID_CARDS))

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<SkyjoGame>({
	name: 'scoreboard-skyjo-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.rounds,
})
const { getGame, updateGame } = store

export const useSkyjoStore = store.useStore
export const deleteGame = store.deleteGame

/** Starts a game; given a table (for a rematch), seats those players in their colors. */
export const addGame = (table: readonly Seat[] = [], setup: SkyjoSetup = DEFAULT_SETUP) =>
	store.addGame({
		rounds: 0,
		enders: [],
		players: seatTable(table).map((p) => ({ ...p, hands: [] })),
		targetScore: setup.targetScore,
		doubleEnder: setup.doubleEnder,
	})

export const setupOf = (game: SkyjoGame): SkyjoSetup => ({
	targetScore: game.targetScore,
	doubleEnder: game.doubleEnder,
})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players), setupOf(game))
}

/**
 * Whether the round's ender doubles: the rule is on, their hand is above 0,
 * and somebody else scored the same or lower.
 */
export const isDoubled = (
	game: Pick<SkyjoGame, 'doubleEnder'>,
	hands: readonly number[],
	enderIndex: number,
) => {
	if (!game.doubleEnder || enderIndex < 0) return false
	const theirs = hands[enderIndex]
	return theirs > 0 && hands.some((h, i) => i !== enderIndex && h <= theirs)
}

/** Each player's score in round `round` (1-based), with the ender's doubling applied. */
export const roundScores = (game: SkyjoGame, round: number) => {
	const hands = game.players.map((p) => p.hands[round - 1])
	const ender = game.players.findIndex((p) => p.id === game.enders[round - 1])
	const doubled = isDoubled(game, hands, ender)
	return hands.map((h, i) => (doubled && i === ender ? h * 2 : h))
}

export type ScoredPlayer = SkyjoPlayer & {
	/** What each round counted for, doubling included. */
	scores: number[]
	total: number
}

/** The players with their round scores and totals worked out. */
export const scorePlayers = (game: SkyjoGame): ScoredPlayer[] => {
	const rounds = Array.from({ length: game.rounds }, (_, r) => roundScores(game, r + 1))
	return game.players.map((player, i) => {
		const scores = rounds.map((round) => round[i])
		return { ...player, scores, total: scores.reduce((sum, s) => sum + s, 0) }
	})
}

/**
 * Once anyone reaches the target at the end of a round, the lowest total
 * wins. Tied for the lowest? They share the win.
 */
export const getWinners = (game: SkyjoGame): ScoredPlayer[] => {
	const players = scorePlayers(game)
	if (game.rounds === 0 || !players.some((p) => p.total >= game.targetScore)) return []

	const lowest = Math.min(...players.map((p) => p.total))
	return players.filter((p) => p.total === lowest)
}

export const isGameOver = (game: SkyjoGame) => getWinners(game).length > 0

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// Low score wins, so someone who skipped rounds would be ahead for free.
	if (game.rounds > 0) {
		throw new Error('Players can only join before the first round is scored.')
	}
	if (game.players.length >= MAX_PLAYERS) {
		throw new Error(`Skyjo seats at most ${MAX_PLAYERS} players.`)
	}

	const player: SkyjoPlayer = { ...newPlayer(seat, game.players), hands: [] }

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// With nobody left, the rounds played go with them.
		if (players.length === 0) return { ...g, rounds: 0, enders: [], players }
		return { ...g, enders: g.enders.map((e) => (e === playerId ? null : e)), players }
	})
}

/**
 * Throws a message to show the user if the round couldn't have happened.
 * One grid scores −16 to 140, the whole table can't be more than 20 under 0
 * (that's every minus card in the deck), and with doubling on somebody has
 * to have ended the round.
 */
const validateRound = (hands: number[], enderId: string | null, game: SkyjoGame) => {
	if (game.players.length < MIN_PLAYERS) {
		throw new Error(`Skyjo needs at least ${MIN_PLAYERS} players.`)
	}
	if (hands.length !== game.players.length || hands.some((h) => !Number.isInteger(h))) {
		throw new Error('Enter a whole-number score for every player.')
	}
	if (enderId !== null && !game.players.some((p) => p.id === enderId)) {
		throw new Error("The player who ended the round isn't in this game")
	}
	if (enderId === null && game.doubleEnder) {
		throw new Error('Pick who ended the round, so the app knows whose score might double.')
	}

	for (const [i, hand] of hands.entries()) {
		const { name } = game.players[i]
		if (hand < MIN_HAND) {
			throw new Error(
				`${name}’s ${hand} can’t happen: the lowest grid in Skyjo is ${MIN_HAND}.`,
			)
		}
		if (hand > MAX_HAND) {
			throw new Error(
				`${name}’s ${hand} can’t happen: the highest grid in Skyjo is ${MAX_HAND}.`,
			)
		}
	}

	const sum = hands.reduce((total, h) => total + h, 0)
	if (sum < DECK_MINUS_POINTS) {
		throw new Error(
			`Those add up to ${sum}, but the whole deck only has ${DECK_MINUS_POINTS} in minus cards between you. Check the scores.`,
		)
	}
	const most = maxTableTotal(game.players.length)
	if (sum > most) {
		throw new Error(
			`Those add up to ${sum}, but the deck’s highest cards only come to ${most} across ${game.players.length} grids. Check the scores.`,
		)
	}
}

/**
 * Scores the next round. `hands` lines up with the players and is saved as
 * entered; `enderId` is who turned over their last card first.
 */
export const addRound = (hands: number[], enderId: string | null, id: string) => {
	const game = getGame(id)
	if (!game) return

	if (isGameOver(game)) throw new Error('This game is already over')
	validateRound(hands, enderId, game)

	updateGame(id, (g) => ({
		...g,
		rounds: g.rounds + 1,
		enders: [...g.enders, enderId],
		players: g.players.map((p, i) => ({ ...p, hands: [...p.hands, hands[i]] })),
	}))
}

/** Replaces round `round` (1-based); `hands` lines up with the players. */
export const editRound = (round: number, hands: number[], enderId: string | null, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.rounds) throw new Error("That round doesn't exist")

	validateRound(hands, enderId, game)

	updateGame(id, (g) => ({
		...g,
		enders: g.enders.map((e, r) => (r === round - 1 ? enderId : e)),
		players: g.players.map((p, i) => ({
			...p,
			hands: p.hands.map((h, r) => (r === round - 1 ? hands[i] : h)),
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
		enders: g.enders.filter((_, r) => r !== round - 1),
		players: g.players.map((p) => ({ ...p, hands: p.hands.filter((_, r) => r !== round - 1) })),
	}))
}

/**
 * Changes the target and the doubling rule. Turning doubling on needs an
 * ender for every round already scored.
 */
export const setRules = (setup: SkyjoSetup, id: string) => {
	const { targetScore } = setup
	if (
		!Number.isInteger(targetScore) ||
		targetScore < MIN_TARGET_SCORE ||
		targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(
			`Enter a whole number from ${MIN_TARGET_SCORE} to ${MAX_TARGET_SCORE.toLocaleString()}.`,
		)
	}
	const game = getGame(id)
	if (!game) return
	if (setup.doubleEnder && !game.doubleEnder) {
		const missing = game.enders.findIndex((e) => e === null)
		if (missing >= 0) {
			throw new Error(
				`Round ${missing + 1} doesn’t say who ended it. Pick someone there first, then turn doubling on.`,
			)
		}
	}

	updateGame(id, (g) => ({ ...g, targetScore, doubleEnder: setup.doubleEnder }))
}

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: SkyjoGame): GameSummary => {
	const winners = getWinners(game)
	return {
		id: game.id,
		...gameTimes(game),
		players: scorePlayers(game).map(({ id, name, colorIndex, profileId, total }) => ({
			id,
			name,
			colorIndex,
			...profileField(profileId),
			score: total,
		})),
		winnerIds: winners.map((p) => p.id),
		progress:
			game.rounds === 0
				? `To ${game.targetScore} · Not started`
				: winners.length > 0
					? `${game.rounds} ${game.rounds === 1 ? 'round' : 'rounds'} played`
					: `Round ${game.rounds} played · To ${game.targetScore}`,
	}
}

type RecordHolder = { name: string; colorIndex: number }

export type SkyjoRecords = {
	/** The lowest grid anyone has scored in a round, and who (the first to get it). */
	bestRound: (RecordHolder & { score: number }) | null
	/** Whoever has ended the most rounds (the first to get there), and how many. */
	topEnder: (RecordHolder & { count: number }) | null
	/** Rounds where the ender's score doubled, across every saved game. */
	doubled: number
	/** Rounds scored across every saved game. */
	roundsPlayed: number
}

/**
 * Skyjo's own Hall of fame records, over every saved game, finished or not.
 * Saved players count as one person across games; guests go by name.
 */
export const getRecords = (games: Iterable<SkyjoGame>): SkyjoRecords => {
	let bestRound: SkyjoRecords['bestRound'] = null
	let topEnder: SkyjoRecords['topEnder'] = null
	let doubled = 0
	let roundsPlayed = 0
	const counts = new Map<string, RecordHolder & { count: number }>()
	for (const game of oldestFirst(games)) {
		roundsPlayed += game.rounds
		for (let r = 0; r < game.rounds; r++) {
			const hands = game.players.map((p) => p.hands[r])
			for (const [i, { name, colorIndex }] of game.players.entries()) {
				if (!bestRound || hands[i] < bestRound.score) {
					bestRound = { name, colorIndex, score: hands[i] }
				}
			}
			const enderIndex = game.players.findIndex((p) => p.id === game.enders[r])
			if (enderIndex < 0) continue
			if (isDoubled(game, hands, enderIndex)) doubled++
			const ender = game.players[enderIndex]
			const key = ender.profileId ?? `name:${ender.name.toLowerCase()}`
			const entry = counts.get(key) ?? {
				name: ender.name,
				colorIndex: ender.colorIndex,
				count: 0,
			}
			entry.count++
			counts.set(key, entry)
			if (!topEnder || entry.count > topEnder.count) topEnder = { ...entry }
		}
	}
	return { bestRound, topEnder, doubled, roundsPlayed }
}
