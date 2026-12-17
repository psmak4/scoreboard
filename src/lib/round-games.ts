/**
 * Uno, Rummy, Gin Rummy, Rummikub and Skip-Bo all score the same way at heart: one
 * player wins each hand and the points come from what's left in the other
 * players' hands. They share one store and one set of screens; this file holds
 * what makes each game different.
 */

import type { CardDeck } from '@/lib/card-count'

export type RoundGameKey = 'uno' | 'rummy' | 'gin' | 'rummikub' | 'skipbo'

/**
 * How one hand is entered and scored.
 * - `collect`: pick who went out, enter what's left in everyone else's hand;
 *   the winner scores the sum (Uno, Rummy).
 * - `zero-sum`: like `collect`, but the losers also lose their own count, and
 *   the winner may hold tiles too when the pool ran dry (Rummikub).
 * - `single`: pick who won the hand and enter the points they scored, bonuses
 *   included (Gin Rummy).
 * - `stockpile`: pick who went out, enter how many cards are left in each
 *   other stockpile; the winner scores a flat bonus plus so much per card
 *   (Skip-Bo).
 * - `tally`: pick who won the hand; they score 1. Nothing else to enter
 *   (Skip-Bo's "count hands won" mode).
 */
export type EntryMode = 'collect' | 'zero-sum' | 'single' | 'stockpile' | 'tally'

/**
 * How a game is scored, picked per game when the config offers `handsMode`.
 * `points` is the config as written; `hands` counts hands won instead.
 */
export type ScoringMode = 'points' | 'hands'

/**
 * How the game ends.
 * - `target`: first to reach the target with the outright highest total wins;
 *   a tie for the lead keeps play going.
 * - `rounds`: after a set number of hands the highest total wins; ties share.
 */
export type GoalKind = 'target' | 'rounds'

export type RoundGameConfig = {
	key: RoundGameKey
	path: string
	name: string
	color: string
	/** Picture on the home card and empty list: a playing card or a tile, with a label. */
	art: { shape: 'card' | 'tile'; label: string; fill: string }
	/** One line for the home page card. */
	blurb: string
	/** Shown on the empty list page. */
	emptyHint: string
	/** "hand" or "round": what the game calls one deal. */
	handWord: string
	minPlayers: number
	maxPlayers: number
	entry: EntryMode
	/** What the entered numbers are, e.g. "card points left in hand". */
	pointsLabel: string
	/** Help text in the score dialog. */
	entryHint: string
	/** Highest number one field accepts: the most one hand could ever be worth. */
	maxPoints: number
	/**
	 * Lowest number for a player who didn't go out (`collect`, `zero-sum` and
	 * `stockpile`), when they always have something left: 1 where every card or
	 * tile is worth at least 1. Defaults to 0.
	 */
	minLeft?: number
	/** Lets players tap the cards left in a hand instead of typing its total (`collect` games). */
	cards?: CardDeck
	/** Rummy only: going out in one turn ("going rummy") doubles the hand. */
	canDouble?: boolean
	/** `stockpile` games: the winner's flat bonus and what each card left is worth. */
	stockpile?: { base: number; perCard: number }
	goal: GoalSettings
	/**
	 * Offer a "count hands won" way to play, picked per game before the first
	 * hand. Its goal is the number of hands to win.
	 */
	handsMode?: { goal: GoalSettings; entryHint: string }
}

export type GoalSettings = {
	kind: GoalKind
	default: number
	min: number
	max: number
	presets: number[]
}

export const UNO: RoundGameConfig = {
	key: 'uno',
	path: '/uno',
	name: 'Uno',
	color: 'var(--sun)',
	art: { shape: 'card', label: '+2', fill: 'var(--tomato)' },
	blurb: 'Match colors and numbers, then shed your hand. Win hands to bank your rivals’ cards. First to 500 wins.',
	emptyHint: 'Deal seven cards each and flip the top card.',
	handWord: 'hand',
	minPlayers: 2,
	maxPlayers: 10,
	entry: 'collect',
	pointsLabel: 'Card points left',
	entryHint:
		'Pick who went out, then count each other hand: number cards at face value, Skip, Reverse and Draw Two 20, Wilds 50. The winner scores it all.',
	maxPoints: 2000,
	goal: { kind: 'target', default: 500, min: 50, max: 5000, presets: [250, 500, 1000] },
}

const FACE_NAMES = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' }

export const RUMMY: RoundGameConfig = {
	key: 'rummy',
	path: '/rummy',
	name: 'Rummy',
	color: 'var(--grape)',
	art: { shape: 'card', label: 'A♠', fill: 'var(--sun)' },
	blurb: 'Meld sets and runs, then go out. Win hands to collect what’s left in everyone else’s. First to 100 wins.',
	emptyHint: 'Deal the cards, flip one to start the discard pile.',
	handWord: 'hand',
	minPlayers: 2,
	maxPlayers: 6,
	entry: 'collect',
	pointsLabel: 'Card points left',
	entryHint:
		'Pick who went out, then count each other hand, or tap its cards: face cards 10, aces 1, the rest at face value. The winner scores it all.',
	// At most ten cards are left in a hand, and none is worth more than 10.
	maxPoints: 100,
	minLeft: 1,
	cards: {
		kinds: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map((rank) => ({
			id: rank,
			label: rank,
			name: (FACE_NAMES as Record<string, string>)[rank] ?? rank,
			points: rank === 'A' ? 1 : ['J', 'Q', 'K'].includes(rank) ? 10 : Number(rank),
			copies: 4,
		})),
		maxCards: 10,
	},
	canDouble: true,
	goal: { kind: 'target', default: 100, min: 25, max: 2000, presets: [100, 150, 250, 500] },
}

/** Gin Rummy end-of-game bonuses; they don't count toward reaching the target. */
export const GIN_GAME_BONUS = 100
export const GIN_SHUTOUT_GAME_BONUS = 200
export const GIN_BOX_BONUS = 25

export const GIN: RoundGameConfig = {
	key: 'gin',
	path: '/gin',
	name: 'Gin Rummy',
	color: 'var(--bubblegum)',
	art: { shape: 'card', label: 'Gin', fill: 'var(--mint)' },
	blurb: 'Two players race to knock or go gin. First to 100 wins, then the bonuses pile on.',
	emptyHint: 'Deal ten cards each and turn the top card up.',
	handWord: 'hand',
	minPlayers: 2,
	maxPlayers: 2,
	entry: 'single',
	pointsLabel: 'Points for the hand',
	entryHint:
		'Pick who scored and enter their points for the hand: the deadwood difference on a knock, plus 25 for gin or an undercut. Skip hands that end in a draw.',
	// Gin against ten cards of pure deadwood: 25 + 100.
	maxPoints: 125,
	goal: { kind: 'target', default: 100, min: 25, max: 1000, presets: [100, 150, 250] },
}

export const RUMMIKUB: RoundGameConfig = {
	key: 'rummikub',
	path: '/rummikub',
	name: 'Rummikub',
	color: 'var(--tangerine)',
	art: { shape: 'tile', label: '13', fill: '#fff' },
	blurb: 'Build runs and groups of tiles. Losers pay for what’s left on their rack. Highest total after the last round wins.',
	emptyHint: 'Everyone draws fourteen tiles and sets up their rack.',
	handWord: 'round',
	minPlayers: 2,
	maxPlayers: 4,
	entry: 'zero-sum',
	pointsLabel: 'Tiles left on rack',
	entryHint:
		'Pick who went out and add up each rack (jokers 30). Everyone else loses their total and the winner gains it all. If the pool ran out, pick the lowest rack and enter it too.',
	maxPoints: 500,
	minLeft: 1,
	goal: { kind: 'rounds', default: 4, min: 1, max: 50, presets: [3, 4, 5, 8] },
}

export const SKIPBO: RoundGameConfig = {
	key: 'skipbo',
	path: '/skipbo',
	name: 'Skip-Bo',
	color: 'var(--sky)',
	art: { shape: 'card', label: '12', fill: 'var(--sun)' },
	blurb: 'Build piles from 1 to 12 and empty your stockpile first. Score 25 plus 5 a card. First to 500 wins.',
	emptyHint: 'Deal everyone a stockpile and five cards in hand.',
	handWord: 'hand',
	minPlayers: 2,
	maxPlayers: 6,
	entry: 'stockpile',
	pointsLabel: 'Cards left in stockpile',
	entryHint:
		'Pick who emptied their stockpile, then count the cards left in everyone else’s. The winner scores 25 plus 5 for each one.',
	// A stockpile starts with 30 cards at most; a team counts two of them.
	maxPoints: 60,
	minLeft: 1,
	stockpile: { base: 25, perCard: 5 },
	goal: { kind: 'target', default: 500, min: 25, max: 5000, presets: [250, 500, 1000] },
	handsMode: {
		goal: { kind: 'target', default: 3, min: 1, max: 50, presets: [1, 3, 5, 7] },
		entryHint: 'Pick who emptied their stockpile. They win the hand.',
	},
}

export const ROUND_GAMES = [UNO, RUMMY, GIN, RUMMIKUB, SKIPBO] as const

/**
 * The config one saved game plays by. Games that offer `handsMode` can be
 * switched to counting hands won; everything else plays by the config as is.
 */
export const configFor = (config: RoundGameConfig, mode?: ScoringMode): RoundGameConfig => {
	if (mode !== 'hands' || !config.handsMode) return config
	return {
		...config,
		entry: 'tally',
		entryHint: config.handsMode.entryHint,
		pointsLabel: 'Hands won',
		goal: config.handsMode.goal,
	}
}

/** One hand as entered; per-player scores are derived with `scoreRound`. */
export type RoundEntry = {
	/** Who went out (or scored, in Gin Rummy). */
	winnerId: string
	/**
	 * The numbers typed in, by player id. `collect`: every player but the winner.
	 * `zero-sum`: everyone, the winner too (0 unless the pool ran out).
	 * `single`: everyone; only the winner's number is above 0.
	 * `stockpile`: every player but the winner (cards left in their stockpile).
	 * `tally`: everyone, all 0; it only records who was dealt in.
	 */
	points: Record<string, number>
	/** Rummy: the winner went out in one turn, so the hand counts double. */
	doubled?: boolean
}

/** What each player scored on one hand, by player id. Players who weren't in it are left out. */
export const scoreRound = (config: RoundGameConfig, round: RoundEntry): Record<string, number> => {
	const { winnerId, points } = round
	const scores: Record<string, number> = {}

	switch (config.entry) {
		case 'collect': {
			let sum = 0
			for (const [id, p] of Object.entries(points)) {
				if (id === winnerId) continue
				scores[id] = 0
				sum += p
			}
			scores[winnerId] = sum * (round.doubled ? 2 : 1)
			break
		}
		case 'zero-sum': {
			const base = points[winnerId] ?? 0
			let sum = 0
			for (const [id, p] of Object.entries(points)) {
				if (id === winnerId) continue
				const owed = Math.max(0, p - base)
				scores[id] = owed === 0 ? 0 : -owed
				sum += owed
			}
			scores[winnerId] = sum
			break
		}
		case 'single':
			for (const id of Object.keys(points)) scores[id] = 0
			scores[winnerId] = points[winnerId] ?? 0
			break
		case 'stockpile': {
			const { base, perCard } = config.stockpile ?? { base: 0, perCard: 1 }
			let cards = 0
			for (const [id, p] of Object.entries(points)) {
				if (id === winnerId) continue
				scores[id] = 0
				cards += p
			}
			scores[winnerId] = base + perCard * cards
			break
		}
		case 'tally':
			for (const id of Object.keys(points)) scores[id] = 0
			scores[winnerId] = 1
			break
	}

	return scores
}
