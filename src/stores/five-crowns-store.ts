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

export type FiveCrownsPlayer = {
	id: string
	name: string
	/** One hand score per round played, so `scores[i]` is round i + 1. */
	scores: number[]
	/** Always the sum of `scores`; recomputed on every change, never edited directly. */
	total: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type FiveCrownsGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** Cards dealt in the first round, which also makes that rank wild (3 = 3s wild). */
	firstCards: number
	/**
	 * Cards dealt in the last round (13 = kings wild). Lower than `firstCards`
	 * when the table counts down from kings.
	 */
	lastCards: number
	/** How many rounds have been scored so far. */
	roundsPlayed: number
	players: FiveCrownsPlayer[]
}

/** The standard game: 3 cards with 3s wild, up to 13 cards with kings wild. */
export const MIN_CARDS = 3
export const MAX_CARDS = 13

export const MIN_PLAYERS = 1
export const MAX_PLAYERS = 7

/** Card values: jokers 50 (six in the deck), wilds 20 (ten of each rank). */
export const JOKER_POINTS = 50
export const WILD_POINTS = 20
const JOKERS_IN_DECK = 6
/** The lowest card is a 3, so a hand that isn't out is worth at least 3. */
export const LOWEST_CARD = 3

/**
 * The worst hand in a round dealing `cards` cards: every joker in the deck,
 * then wilds for the rest.
 */
export const maxRoundScore = (cards: number) =>
	Math.min(cards, JOKERS_IN_DECK) * JOKER_POINTS +
	Math.max(0, cards - JOKERS_IN_DECK) * WILD_POINTS

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

export type RoundSetup = { firstCards: number; lastCards: number }

export const FULL_GAME: RoundSetup = { firstCards: MIN_CARDS, lastCards: MAX_CARDS }

/** "3" to "10", then "J", "Q", "K". */
export const rankLabel = (cards: number) =>
	cards === 11 ? 'J' : cards === 12 ? 'Q' : cards === 13 ? 'K' : String(cards)

const RANK_NAMES: Record<number, string> = { 11: 'Jack', 12: 'Queen', 13: 'King' }

/**
 * The cards for tapping out a hand in a round dealing `cards` cards: 3 to K at
 * face value (J 11, Q 12, K 13), ten of each across the five suits, except this
 * round's wild rank is 20; and six jokers at 50. Nobody holds more than they
 * were dealt.
 */
export const fiveCrownsDeck = (cards: number): CardDeck => ({
	kinds: [
		...Array.from({ length: MAX_CARDS - LOWEST_CARD + 1 }, (_, i) => {
			const rank = LOWEST_CARD + i
			const wild = rank === cards
			return {
				id: String(rank),
				label: rankLabel(rank),
				name: RANK_NAMES[rank] ?? String(rank),
				points: wild ? WILD_POINTS : rank,
				copies: 10,
				...(wild ? { highlight: true, tag: 'wild' } : {}),
			}
		}),
		{
			id: 'joker',
			label: 'Joker',
			points: JOKER_POINTS,
			copies: JOKERS_IN_DECK,
			highlight: true,
		},
	],
	maxCards: cards,
})

/** "3s" to "10s", then "Jacks", "Queens", "Kings". */
export const wildName = (cards: number) =>
	cards === 11 ? 'Jacks' : cards === 12 ? 'Queens' : cards === 13 ? 'Kings' : `${cards}s`

/** How many rounds a setup lasts: 11 for the full game. */
export const roundCount = ({ firstCards, lastCards }: RoundSetup) =>
	Math.abs(lastCards - firstCards) + 1

/** Cards dealt in round `round` (1-based); that rank is wild. */
export const cardsForRound = ({ firstCards, lastCards }: RoundSetup, round: number) =>
	firstCards + (lastCards >= firstCards ? 1 : -1) * (round - 1)

/** Every round's card count, in the order they're dealt. */
export const dealOrder = (setup: RoundSetup) =>
	Array.from({ length: roundCount(setup) }, (_, i) => cardsForRound(setup, i + 1))

const withTotals = (players: FiveCrownsPlayer[]) =>
	players.map((p) => ({ ...p, total: p.scores.reduce((sum, s) => sum + s, 0) }))

const store = createGameStore<FiveCrownsGame>({
	name: 'scoreboard-five-crowns-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.roundsPlayed,
})
const { getGame, updateGame } = store

export const useFiveCrownsStore = store.useStore
export const deleteGame = store.deleteGame

const checkSetup = ({ firstCards, lastCards }: RoundSetup) => {
	const ok = (n: number) => Number.isInteger(n) && n >= MIN_CARDS && n <= MAX_CARDS
	if (!ok(firstCards) || !ok(lastCards)) {
		throw new Error(`Each round deals ${MIN_CARDS} to ${MAX_CARDS} cards.`)
	}
}

/**
 * Starts a game; given a table (for a rematch), seats those players in their
 * colors. `setup` picks the rounds, the full 3s-to-kings game by default.
 */
export const addGame = (table: readonly Seat[] = [], setup: RoundSetup = FULL_GAME) => {
	checkSetup(setup)
	return store.addGame({
		firstCards: setup.firstCards,
		lastCards: setup.lastCards,
		roundsPlayed: 0,
		players: seatTable(table).map((p) => ({ ...p, scores: [], total: 0 })),
	})
}

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return (
		game &&
		addGame(playAgainTable(game.players), {
			firstCards: game.firstCards,
			lastCards: game.lastCards,
		})
	)
}

export const isGameOver = (game: FiveCrownsGame) =>
	game.players.length > 0 && game.roundsPlayed >= roundCount(game)

/** The round being played now (1-based), or null once the game is over. */
export const currentRound = (game: FiveCrownsGame) =>
	isGameOver(game) ? null : game.roundsPlayed + 1

/** After the last round, everyone with the lowest total wins; ties share the win. */
export const getWinners = (game: FiveCrownsGame): FiveCrownsPlayer[] => {
	if (!isGameOver(game)) return []

	const lowest = Math.min(...game.players.map((p) => p.total))
	return game.players.filter((p) => p.total === lowest)
}

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// Low score wins, so someone who skipped rounds would be ahead for free.
	if (game.roundsPlayed > 0) {
		throw new Error('Players can only join before the first round is scored.')
	}
	if (game.players.length >= MAX_PLAYERS) {
		throw new Error(`Five Crowns seats at most ${MAX_PLAYERS} players.`)
	}

	const player: FiveCrownsPlayer = { ...newPlayer(seat, game.players), scores: [], total: 0 }

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// With nobody left, the rounds played go with them.
		return { ...g, roundsPlayed: players.length === 0 ? 0 : g.roundsPlayed, players }
	})
}

/**
 * Throws a message to show the user if round `round` (1-based) couldn't have
 * scored this way: hands are 0 (out) or at least one 3, no more than the round's
 * cards could be worth, and with two or more playing somebody went out.
 */
const validateScores = (scores: number[], round: number, game: FiveCrownsGame) => {
	if (scores.length !== game.players.length || scores.some((s) => !Number.isInteger(s))) {
		throw new Error('Enter a whole-number score for every player.')
	}
	const cards = cardsForRound(game, round)
	const max = maxRoundScore(cards)
	scores.forEach((s, i) => {
		const name = game.players[i].name
		if (s < 0) throw new Error(`${name} can't score below 0.`)
		if (s > 0 && s < LOWEST_CARD) {
			throw new Error(`${name} can't score ${s}: the lowest card is a 3.`)
		}
		if (s > max) {
			throw new Error(
				`${name} can't score more than ${max} with ${cards} cards (jokers are 50, wilds 20).`,
			)
		}
	})
	if (scores.length > 1 && !scores.includes(0)) {
		throw new Error('Somebody went out to end the round. Give them 0.')
	}
}

/** Scores the next round; `scores` lines up with the players (0 for whoever went out). */
export const addRound = (scores: number[], id: string) => {
	const game = getGame(id)
	if (!game) return

	if (isGameOver(game)) throw new Error('This game is already over')
	validateScores(scores, game.roundsPlayed + 1, game)

	updateGame(id, (g) => ({
		...g,
		roundsPlayed: g.roundsPlayed + 1,
		players: withTotals(g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] }))),
	}))
}

/** Replaces the scores of round `round` (1-based); `scores` lines up with the players. */
export const editRound = (round: number, scores: number[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > game.roundsPlayed) throw new Error("That round doesn't exist")

	validateScores(scores, round, game)

	updateGame(id, (g) => ({
		...g,
		players: withTotals(
			g.players.map((p, i) => ({
				...p,
				scores: p.scores.map((s, r) => (r === round - 1 ? scores[i] : s)),
			})),
		),
	}))
}

/**
 * Removes the last round scored. Only the last one can go, since each round's
 * card count and wild card follow from its place in the game.
 */
export const deleteLastRound = (id: string) => {
	const game = getGame(id)
	if (!game) return
	if (game.roundsPlayed === 0) throw new Error('No rounds have been scored yet')

	updateGame(id, (g) => ({
		...g,
		roundsPlayed: g.roundsPlayed - 1,
		players: withTotals(g.players.map((p) => ({ ...p, scores: p.scores.slice(0, -1) }))),
	}))
}

/**
 * Changes which rounds the game deals. Rounds already scored keep their card
 * counts, so mid-game only the end can move, and not before the rounds played.
 */
export const setRounds = (setup: RoundSetup, id: string) => {
	const game = getGame(id)
	if (!game) return

	checkSetup(setup)
	for (let round = 1; round <= game.roundsPlayed; round++) {
		if (cardsForRound(setup, round) !== cardsForRound(game, round)) {
			throw new Error(
				`${game.roundsPlayed === 1 ? '1 round is' : `${game.roundsPlayed} rounds are`} already scored, so only the last round can change.`,
			)
		}
	}
	if (roundCount(setup) < game.roundsPlayed) {
		throw new Error(`${game.roundsPlayed} rounds are already scored. Delete some first.`)
	}

	updateGame(id, (g) => ({ ...g, firstCards: setup.firstCards, lastCards: setup.lastCards }))
}

/** "3s to Kings" or "Kings down to 3s". */
export const setupLabel = (setup: RoundSetup) =>
	setup.lastCards >= setup.firstCards
		? `${wildName(setup.firstCards)} to ${wildName(setup.lastCards)}`
		: `${wildName(setup.firstCards)} down to ${wildName(setup.lastCards)}`

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: FiveCrownsGame): GameSummary => {
	const rounds = roundCount(game)
	const next = currentRound(game)
	return {
		id: game.id,
		...gameTimes(game),
		players: game.players.map(({ id, name, colorIndex, profileId, total }) => ({
			id,
			name,
			colorIndex,
			...profileField(profileId),
			score: total,
		})),
		winnerIds: getWinners(game).map((p) => p.id),
		progress:
			game.roundsPlayed === 0
				? `${rounds} rounds · Not started`
				: next === null
					? `${rounds} rounds played`
					: `Round ${next} of ${rounds} · ${wildName(cardsForRound(game, next))} wild`,
	}
}

export type FiveCrownsRecords = {
	/** The lowest winning total in a full 11-round game, and who (the first to get it). */
	bestGame: { name: string; colorIndex: number; score: number } | null
	/** Rounds where someone went out (scored 0), across every saved game. */
	wentOut: number
	/** Rounds scored across every saved game. */
	roundsPlayed: number
}

/** Five Crowns' own Hall of fame records, over every saved game. */
export const getRecords = (games: Iterable<FiveCrownsGame>): FiveCrownsRecords => {
	let bestGame: FiveCrownsRecords['bestGame'] = null
	let wentOut = 0
	let roundsPlayed = 0
	for (const game of oldestFirst(games)) {
		roundsPlayed += game.roundsPlayed
		for (const player of game.players) {
			wentOut += player.scores.filter((s) => s === 0).length
		}
		// Shorter games would make for easy records, so only full games count.
		if (roundCount(game) !== roundCount(FULL_GAME)) continue
		for (const { name, colorIndex, total } of getWinners(game)) {
			if (!bestGame || total < bestGame.score) bestGame = { name, colorIndex, score: total }
		}
	}
	return { bestGame, wentOut, roundsPlayed }
}
