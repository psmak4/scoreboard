import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import type { GameSummary } from '@/lib/game-summary'

/**
 * How a box is scored at the table:
 * - `count`: how many dice show the face, times the face (Ones to Sixes).
 * - `fixed`: a set score or a scratch (Full House, straights, Yahtzee).
 * - `sum`: the total of all five dice, or a scratch (kinds and Chance).
 */
export type CategoryKind = 'count' | 'fixed' | 'sum'

export type Category = {
	id: CategoryId
	name: string
	section: 'upper' | 'lower'
	kind: CategoryKind
	/** The face for `count` boxes, the set score for `fixed` boxes. */
	value?: number
	/** A short reminder of what the box needs, shown in the score dialog. */
	hint: string
	/** Whether the box can be scratched for 0. Chance can't score 0: five dice add up to at least 5. */
	canScratch: boolean
}

export const CATEGORIES = [
	{
		id: 'ones',
		name: 'Ones',
		section: 'upper',
		kind: 'count',
		value: 1,
		hint: 'Add up the ones.',
		canScratch: true,
	},
	{
		id: 'twos',
		name: 'Twos',
		section: 'upper',
		kind: 'count',
		value: 2,
		hint: 'Add up the twos.',
		canScratch: true,
	},
	{
		id: 'threes',
		name: 'Threes',
		section: 'upper',
		kind: 'count',
		value: 3,
		hint: 'Add up the threes.',
		canScratch: true,
	},
	{
		id: 'fours',
		name: 'Fours',
		section: 'upper',
		kind: 'count',
		value: 4,
		hint: 'Add up the fours.',
		canScratch: true,
	},
	{
		id: 'fives',
		name: 'Fives',
		section: 'upper',
		kind: 'count',
		value: 5,
		hint: 'Add up the fives.',
		canScratch: true,
	},
	{
		id: 'sixes',
		name: 'Sixes',
		section: 'upper',
		kind: 'count',
		value: 6,
		hint: 'Add up the sixes.',
		canScratch: true,
	},
	{
		id: 'threeKind',
		name: '3 of a kind',
		section: 'lower',
		kind: 'sum',
		hint: 'Three matching dice. Score the total of all five.',
		canScratch: true,
	},
	{
		id: 'fourKind',
		name: '4 of a kind',
		section: 'lower',
		kind: 'sum',
		hint: 'Four matching dice. Score the total of all five.',
		canScratch: true,
	},
	{
		id: 'fullHouse',
		name: 'Full house',
		section: 'lower',
		kind: 'fixed',
		value: 25,
		hint: 'Three of one number and two of another.',
		canScratch: true,
	},
	{
		id: 'smallStraight',
		name: 'Sm. straight',
		section: 'lower',
		kind: 'fixed',
		value: 30,
		hint: 'Four in a row, like 2-3-4-5.',
		canScratch: true,
	},
	{
		id: 'largeStraight',
		name: 'Lg. straight',
		section: 'lower',
		kind: 'fixed',
		value: 40,
		hint: 'Five in a row, like 1-2-3-4-5.',
		canScratch: true,
	},
	{
		id: 'yahtzee',
		name: 'Yahtzee',
		section: 'lower',
		kind: 'fixed',
		value: 50,
		hint: 'All five dice the same.',
		canScratch: true,
	},
	{
		id: 'chance',
		name: 'Chance',
		section: 'lower',
		kind: 'sum',
		hint: 'Anything goes. Score the total of all five.',
		canScratch: false,
	},
] as const satisfies readonly (Omit<Category, 'id'> & { id: string })[]

export type CategoryId = (typeof CATEGORIES)[number]['id']

export const UPPER_CATEGORIES = CATEGORIES.filter((c) => c.section === 'upper')
export const LOWER_CATEGORIES = CATEGORIES.filter((c) => c.section === 'lower')

export const UPPER_BONUS_THRESHOLD = 63
export const UPPER_BONUS = 35
export const YAHTZEE_BONUS = 100
/** One bonus per extra Yahtzee, and each one also fills one of the other 12 boxes. */
export const MAX_YAHTZEE_BONUSES = CATEGORIES.length - 1

export const MIN_DICE_SUM = 5
export const MAX_DICE_SUM = 30

export type YahtzeePlayer = {
	id: string
	name: string
	/** The score written in each box; a box that's missing hasn't been filled yet. 0 means scratched. */
	scores: Partial<Record<CategoryId, number>>
	/** Extra Yahtzees rolled after scoring 50 in the Yahtzee box, worth 100 each. */
	yahtzeeBonuses: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type YahtzeeGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	players: YahtzeePlayer[]
}

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<YahtzeeGame>({
	name: 'scoreboard-yahtzee-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
})
const { getGame, updateGame } = store

export const useYahtzeeStore = store.useStore
export const deleteGame = store.deleteGame

/**
 * Starts a game and returns its id. Pass a table (from an earlier game) to
 * seat the same players, in the same colors, with blank cards for a rematch.
 */
export const addGame = (table: readonly Seat[] = []) =>
	store.addGame({
		players: seatTable(table).map((p) => ({ ...p, scores: {}, yahtzeeBonuses: 0 })),
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players))
}

export const getCategory = (id: CategoryId): Category =>
	CATEGORIES.find((c) => c.id === id) as Category

const sumOf = (player: YahtzeePlayer, categories: readonly { id: CategoryId }[]) =>
	categories.reduce((sum, c) => sum + (player.scores[c.id] ?? 0), 0)

export const filledCount = (player: YahtzeePlayer) =>
	CATEGORIES.filter((c) => player.scores[c.id] !== undefined).length

export const isCardFull = (player: YahtzeePlayer) => filledCount(player) === CATEGORIES.length

/** Every subtotal on the card, worked out from the boxes so it can never drift. */
export const getTotals = (player: YahtzeePlayer) => {
	const upper = sumOf(player, UPPER_CATEGORIES)
	const upperBonus = upper >= UPPER_BONUS_THRESHOLD ? UPPER_BONUS : 0
	const upperDone = UPPER_CATEGORIES.every((c) => player.scores[c.id] !== undefined)
	const yahtzeeBonus = player.yahtzeeBonuses * YAHTZEE_BONUS
	const lower = sumOf(player, LOWER_CATEGORIES) + yahtzeeBonus
	return {
		upper,
		upperBonus,
		/** Points still needed for the upper bonus, or null once it's won or out of reach. */
		upperBonusToGo: upperBonus > 0 || upperDone ? null : UPPER_BONUS_THRESHOLD - upper,
		yahtzeeBonus,
		lower,
		grand: upper + upperBonus + lower,
	}
}

export const withTotal = (player: YahtzeePlayer) => ({ ...player, total: getTotals(player).grand })

export const isGameOver = (game: YahtzeeGame) =>
	game.players.length > 0 && game.players.every(isCardFull)

/** Once every card is full, everyone with the highest grand total wins; ties share the win. */
export const getWinners = (game: YahtzeeGame) => {
	if (!isGameOver(game)) return []

	const players = game.players.map(withTotal)
	const highest = Math.max(...players.map((p) => p.total))
	return players.filter((p) => p.total === highest)
}

/**
 * Whose turn it probably is: the player with the fewest boxes filled, earliest
 * seat first. Turns go round the table, so this follows play without a
 * separate turn counter, and a fix to an old box doesn't throw it off.
 */
export const getUpNext = (game: YahtzeeGame) => {
	if (isGameOver(game)) return undefined

	return game.players.reduce<YahtzeePlayer | undefined>(
		(best, p) => (best === undefined || filledCount(p) < filledCount(best) ? p : best),
		undefined,
	)
}

const updatePlayer = (
	id: string,
	playerId: string,
	update: (player: YahtzeePlayer) => YahtzeePlayer,
) =>
	updateGame(id, (g) => ({
		...g,
		players: g.players.map((p) => (p.id === playerId ? update(p) : p)),
	}))

const findPlayer = (id: string, playerId: string) => {
	const game = getGame(id)
	const player = game?.players.find((p) => p.id === playerId)
	if (!game || !player) throw new Error("That player isn't in this game")
	return { game, player }
}

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')

	const player: YahtzeePlayer = {
		...newPlayer(seat, game.players),
		scores: {},
		yahtzeeBonuses: 0,
	}

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => ({ ...g, players: g.players.filter((p) => p.id !== playerId) }))
}

/** Every score a box can hold, so a typo can't land on the card. */
export const allowedScores = (category: Category): number[] => {
	const scratch = category.canScratch ? [0] : []
	switch (category.kind) {
		case 'count':
			return Array.from({ length: 6 }, (_, n) => n * (category.value ?? 0))
		case 'fixed':
			return [...scratch, category.value ?? 0]
		case 'sum':
			return [
				...scratch,
				...Array.from(
					{ length: MAX_DICE_SUM - MIN_DICE_SUM + 1 },
					(_, i) => MIN_DICE_SUM + i,
				),
			]
	}
}

/** Writes `score` in a box, or changes what's already there. */
export const setScore = (playerId: string, categoryId: CategoryId, score: number, id: string) => {
	const { player } = findPlayer(id, playerId)
	const category = getCategory(categoryId)

	if (!allowedScores(category).includes(score)) {
		if (category.kind === 'sum') {
			throw new Error(
				`Enter the total of all five dice, from ${MIN_DICE_SUM} to ${MAX_DICE_SUM}${category.canScratch ? ', or scratch it' : ''}.`,
			)
		}
		throw new Error(`${score} can't go in ${category.name}.`)
	}
	if (categoryId === 'yahtzee' && score !== 50 && player.yahtzeeBonuses > 0) {
		throw new Error(
			'Bonus Yahtzees only count with 50 in the Yahtzee box. Remove the bonuses first.',
		)
	}

	updatePlayer(id, playerId, (p) => ({ ...p, scores: { ...p.scores, [categoryId]: score } }))
}

/** Empties a box that was filled by mistake. */
export const clearScore = (playerId: string, categoryId: CategoryId, id: string) => {
	const { player } = findPlayer(id, playerId)
	if (categoryId === 'yahtzee' && player.yahtzeeBonuses > 0) {
		throw new Error(
			'Bonus Yahtzees only count with 50 in the Yahtzee box. Remove the bonuses first.',
		)
	}

	updatePlayer(id, playerId, (p) => {
		const scores = { ...p.scores }
		delete scores[categoryId]
		return { ...p, scores }
	})
}

/** Adds (`change` = 1) or takes back (`change` = -1) a bonus Yahtzee. */
export const changeYahtzeeBonuses = (playerId: string, change: 1 | -1, id: string) => {
	const { player } = findPlayer(id, playerId)
	const next = player.yahtzeeBonuses + change

	if (change > 0 && player.scores.yahtzee !== 50) {
		throw new Error('A bonus Yahtzee needs 50 in the Yahtzee box first.')
	}
	if (next < 0) return
	if (next > MAX_YAHTZEE_BONUSES) {
		throw new Error(`A card has room for at most ${MAX_YAHTZEE_BONUSES} bonus Yahtzees.`)
	}

	updatePlayer(id, playerId, (p) => ({ ...p, yahtzeeBonuses: next }))
}

/** Which turn the table is on: one past the fewest boxes anyone has filled, up to 13. */
export const currentTurn = (game: YahtzeeGame) =>
	Math.min(CATEGORIES.length, ...game.players.map((p) => filledCount(p) + 1))

/** The landing page's view of a game: its mini scoreboard, stats and rematch table. */
export const summarizeGame = (game: YahtzeeGame): GameSummary => {
	const started = game.players.some((p) => filledCount(p) > 0)
	return {
		id: game.id,
		...gameTimes(game),
		players: game.players.map((p) => ({
			id: p.id,
			name: p.name,
			colorIndex: p.colorIndex,
			...profileField(p.profileId),
			score: getTotals(p).grand,
		})),
		winnerIds: getWinners(game).map((p) => p.id),
		progress: started ? `Turn ${currentTurn(game)} of ${CATEGORIES.length}` : 'Not started',
	}
}

/** Yahtzees a player rolled: the 50 in the box plus every bonus Yahtzee. */
export const yahtzeeCount = (player: YahtzeePlayer) =>
	(player.scores.yahtzee === 50 ? 1 : 0) + player.yahtzeeBonuses

export type YahtzeeRecords = {
	/** The best grand total on any finished card. */
	highScore: { name: string; colorIndex: number; score: number; createdAt: Date } | null
	/** Who has rolled the most Yahtzees across every saved game, matched by name. */
	mostYahtzees: { name: string; colorIndex: number; count: number } | null
}

/**
 * The Yahtzee-only Hall of fame records. High score counts finished games only,
 * so a half-filled card can't hold it; Yahtzees count wherever they were rolled.
 * Ties go to whoever got there first.
 */
export const getRecords = (games: Iterable<YahtzeeGame>): YahtzeeRecords => {
	const oldestFirst = [...games].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

	let highScore: YahtzeeRecords['highScore'] = null
	const yahtzees = new Map<string, { name: string; colorIndex: number; count: number }>()

	for (const game of oldestFirst) {
		const over = isGameOver(game)
		for (const player of game.players) {
			const score = getTotals(player).grand
			if (over && (!highScore || score > highScore.score)) {
				highScore = {
					name: player.name,
					colorIndex: player.colorIndex,
					score,
					createdAt: game.createdAt,
				}
			}
			const count = yahtzeeCount(player)
			if (count === 0) continue
			const key = player.name.trim().toLowerCase()
			const row = yahtzees.get(key)
			yahtzees.set(key, {
				name: player.name,
				colorIndex: player.colorIndex,
				count: (row?.count ?? 0) + count,
			})
		}
	}

	let mostYahtzees: YahtzeeRecords['mostYahtzees'] = null
	for (const row of yahtzees.values()) {
		if (!mostYahtzees || row.count > mostYahtzees.count) mostYahtzees = row
	}

	return { highScore, mostYahtzees }
}
