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

export type HeartsPlayer = {
	id: string
	name: string
	/** The points they took each hand, as entered, so `scores[i]` is hand i + 1. */
	scores: number[]
	/** Always the sum of `scores`; recomputed on every change, never edited directly. */
	total: number
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

/**
 * How a moon shot is scored. Standard rules add 26 to everyone else; plenty of
 * tables take 26 off the shooter instead.
 */
export type MoonRule = 'others-add' | 'shooter-subtracts'

export type HeartsGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** How many hands have been scored so far. */
	hands: number
	/** Who shot the moon each hand (`moons[i]` is hand i + 1), or null. Only for the records. */
	moons: (string | null)[]
	players: HeartsPlayer[]
	/** The game ends after the hand where anyone reaches this. */
	targetScore: number
	moonRule: MoonRule
	/** House rule: the jack of diamonds is worth −10 to whoever takes it. */
	jackOfDiamonds: boolean
}

/** All the penalty points in one hand: 13 hearts and the queen of spades. */
export const POINTS_PER_HAND = 26
export const JACK_OF_DIAMONDS = -10

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 6

export const DEFAULT_TARGET_SCORE = 100
export const MIN_TARGET_SCORE = 25
export const MAX_TARGET_SCORE = 1000

export type HeartsSetup = Pick<HeartsGame, 'targetScore' | 'moonRule' | 'jackOfDiamonds'>

export const DEFAULT_SETUP: HeartsSetup = {
	targetScore: DEFAULT_TARGET_SCORE,
	moonRule: 'others-add',
	jackOfDiamonds: false,
}

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const withTotals = (players: HeartsPlayer[]) =>
	players.map((p) => ({ ...p, total: p.scores.reduce((sum, s) => sum + s, 0) }))

const store = createGameStore<HeartsGame>({
	name: 'scoreboard-hearts-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.hands,
})
const { getGame, updateGame } = store

export const useHeartsStore = store.useStore
export const deleteGame = store.deleteGame

/** Starts a game; given a table (for a rematch), seats those players in their colors. */
export const addGame = (table: readonly Seat[] = [], setup: HeartsSetup = DEFAULT_SETUP) =>
	store.addGame({
		hands: 0,
		moons: [],
		players: seatTable(table).map((p) => ({ ...p, scores: [], total: 0 })),
		targetScore: setup.targetScore,
		moonRule: setup.moonRule,
		jackOfDiamonds: setup.jackOfDiamonds,
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return (
		game &&
		addGame(playAgainTable(game.players), {
			targetScore: game.targetScore,
			moonRule: game.moonRule,
			jackOfDiamonds: game.jackOfDiamonds,
		})
	)
}

/**
 * Once anyone reaches the target, the lowest total wins. A tie for the lowest
 * means nobody has won yet, so the table plays another hand.
 */
export const getWinners = (game: HeartsGame): HeartsPlayer[] => {
	if (!game.players.some((p) => p.total >= game.targetScore)) return []

	const lowest = Math.min(...game.players.map((p) => p.total))
	const leaders = game.players.filter((p) => p.total === lowest)
	return leaders.length === 1 ? leaders : []
}

/** True when someone has reached the target but the lowest total is tied. */
export const isTiedAtTarget = (game: HeartsGame) =>
	game.players.some((p) => p.total >= game.targetScore) && getWinners(game).length === 0

export const isGameOver = (game: HeartsGame) => getWinners(game).length > 0

/**
 * What one hand's points add up to when nobody shoots the moon: 26, less 10
 * when the jack of diamonds is in play.
 */
export const expectedHandTotal = (game: Pick<HeartsGame, 'jackOfDiamonds'>) =>
	POINTS_PER_HAND + (game.jackOfDiamonds ? JACK_OF_DIAMONDS : 0)

/**
 * The scores for a hand where `shooterIndex` took every penalty card, under
 * the game's moon rule. With the jack of diamonds in play it still goes to
 * whoever took it; the table can adjust the filled-in scores.
 */
export const moonScores = (game: Pick<HeartsGame, 'players' | 'moonRule'>, shooterIndex: number) =>
	game.players.map((_, i) =>
		game.moonRule === 'others-add'
			? i === shooterIndex
				? 0
				: POINTS_PER_HAND
			: i === shooterIndex
				? -POINTS_PER_HAND
				: 0,
	)

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// Low score wins, so someone who skipped hands would be ahead for free.
	if (game.hands > 0) {
		throw new Error('Players can only join before the first hand is scored.')
	}
	if (game.players.length >= MAX_PLAYERS) {
		throw new Error(`Hearts seats at most ${MAX_PLAYERS} players.`)
	}

	const player: HeartsPlayer = { ...newPlayer(seat, game.players), scores: [], total: 0 }

	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		// With nobody left, the hands played go with them.
		if (players.length === 0) return { ...g, hands: 0, moons: [], players }
		return {
			...g,
			moons: g.moons.map((m) => (m === playerId ? null : m)),
			players,
		}
	})
}

/**
 * Throws a message to show the user if the hand couldn't have happened. Every
 * heart and the queen of spades get taken, so a hand always adds up to 26
 * (16 with the jack of diamonds), and taking all 26 is shooting the moon.
 */
const validateHand = (scores: number[], moonBy: string | null, game: HeartsGame) => {
	if (game.players.length < MIN_PLAYERS) {
		throw new Error(`Hearts needs at least ${MIN_PLAYERS} players.`)
	}
	if (scores.length !== game.players.length || scores.some((s) => !Number.isInteger(s))) {
		throw new Error('Enter a whole-number score for every player.')
	}
	if (moonBy !== null && !game.players.some((p) => p.id === moonBy)) {
		throw new Error("The moon shooter isn't in this game")
	}

	const jack = game.jackOfDiamonds ? JACK_OF_DIAMONDS : 0

	if (moonBy !== null) {
		const shooter = game.players.findIndex((p) => p.id === moonBy)
		const expected = moonScores(game, shooter)
		// Only the jack of diamonds can move a score off the moon's.
		const off = scores.map((s, i) => s - expected[i]).filter((d) => d !== 0)
		const fits = off.length === 0 ? jack === 0 : off.length === 1 && off[0] === jack
		if (!fits) {
			throw new Error(
				game.moonRule === 'others-add'
					? `When ${game.players[shooter].name} shoots the moon, they score 0 and everyone else 26${jack ? ', and whoever took the jack of diamonds takes 10 off' : ''}.`
					: `When ${game.players[shooter].name} shoots the moon, they take 26 off and everyone else scores 0${jack ? ', and whoever took the jack of diamonds takes 10 off' : ''}.`,
			)
		}
		return
	}

	const lowest = Math.min(0, jack)
	const tooLow = scores.findIndex((s) => s < lowest)
	if (tooLow >= 0) {
		throw new Error(
			jack
				? `${game.players[tooLow].name} can't score below −10 without shooting the moon.`
				: `${game.players[tooLow].name} can't score below 0 without shooting the moon.`,
		)
	}
	// Taking all 26 penalty points is a moon, so a plain hand never has a 26.
	const allOf = scores.indexOf(POINTS_PER_HAND)
	if (allOf >= 0) {
		throw new Error(
			`${game.players[allOf].name} took every heart and the queen. That's shooting the moon, so tap Shot the moon.`,
		)
	}
	const tooHigh = scores.findIndex((s) => s > POINTS_PER_HAND)
	if (tooHigh >= 0) {
		throw new Error(
			`${game.players[tooHigh].name} can't take more than ${POINTS_PER_HAND} points in one hand.`,
		)
	}
	const sum = scores.reduce((total, s) => total + s, 0)
	const expected = expectedHandTotal(game)
	if (sum !== expected) {
		throw new Error(
			`That adds up to ${sum}, but every hand comes to ${expected}${jack ? ' (26 in penalty cards, less 10 for the jack)' : ' (13 hearts and the queen of spades)'}.`,
		)
	}
}

/**
 * Scores the next hand. `scores` lines up with the players and is saved as
 * entered; `moonBy` is who shot the moon, if anyone, for the records.
 */
export const addHand = (scores: number[], id: string, moonBy: string | null = null) => {
	const game = getGame(id)
	if (!game) return

	if (isGameOver(game)) throw new Error('This game is already over')
	validateHand(scores, moonBy, game)

	updateGame(id, (g) => ({
		...g,
		hands: g.hands + 1,
		moons: [...g.moons, moonBy],
		players: withTotals(g.players.map((p, i) => ({ ...p, scores: [...p.scores, scores[i]] }))),
	}))
}

/** Replaces hand `hand` (1-based); `scores` lines up with the players. */
export const editHand = (
	hand: number,
	scores: number[],
	id: string,
	moonBy: string | null = null,
) => {
	const game = getGame(id)
	if (!game) return
	if (hand < 1 || hand > game.hands) throw new Error("That hand doesn't exist")

	validateHand(scores, moonBy, game)

	updateGame(id, (g) => ({
		...g,
		moons: g.moons.map((m, h) => (h === hand - 1 ? moonBy : m)),
		players: withTotals(
			g.players.map((p, i) => ({
				...p,
				scores: p.scores.map((s, h) => (h === hand - 1 ? scores[i] : s)),
			})),
		),
	}))
}

/** Removes hand `hand` (1-based) from the game; later hands move up. */
export const deleteHand = (hand: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (hand < 1 || hand > game.hands) throw new Error("That hand doesn't exist")

	updateGame(id, (g) => ({
		...g,
		hands: g.hands - 1,
		moons: g.moons.filter((_, h) => h !== hand - 1),
		players: withTotals(
			g.players.map((p) => ({ ...p, scores: p.scores.filter((_, h) => h !== hand - 1) })),
		),
	}))
}

/** Changes the target and house rules. Scores already entered stay as they are. */
export const setRules = (setup: HeartsSetup, id: string) => {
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
	if (
		game &&
		game.hands > 0 &&
		(setup.moonRule !== game.moonRule || setup.jackOfDiamonds !== game.jackOfDiamonds)
	) {
		throw new Error(
			'The moon and jack rules are set once the first hand is scored, since those hands add up by them.',
		)
	}

	updateGame(id, (g) => ({
		...g,
		targetScore,
		moonRule: setup.moonRule,
		jackOfDiamonds: setup.jackOfDiamonds,
	}))
}

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: HeartsGame): GameSummary => ({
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
		game.hands === 0
			? `To ${game.targetScore} · Not started`
			: isTiedAtTarget(game)
				? `Tied after hand ${game.hands}`
				: `Hand ${game.hands} played · To ${game.targetScore}`,
})

type RecordHolder = { name: string; colorIndex: number }

export type HeartsRecords = {
	/** Whoever shot the moon most often across every game (the first to get there), and how often. */
	moonShooter: (RecordHolder & { count: number }) | null
	/** Moon shots across every saved game. */
	moonShots: number
	/** Hands scored across every saved game. */
	handsPlayed: number
}

/**
 * Hearts' own Hall of fame records, over every saved game, finished or not.
 * Saved players count as one person across games; guests go by name.
 */
export const getRecords = (games: Iterable<HeartsGame>): HeartsRecords => {
	let handsPlayed = 0
	let moonShots = 0
	const counts = new Map<string, RecordHolder & { count: number }>()
	let moonShooter: HeartsRecords['moonShooter'] = null
	for (const game of oldestFirst(games)) {
		handsPlayed += game.hands
		for (const shooterId of game.moons) {
			const shooter = game.players.find((p) => p.id === shooterId)
			if (!shooter) continue
			moonShots++
			const key = shooter.profileId ?? `name:${shooter.name.toLowerCase()}`
			const entry = counts.get(key) ?? {
				name: shooter.name,
				colorIndex: shooter.colorIndex,
				count: 0,
			}
			entry.count++
			counts.set(key, entry)
			if (!moonShooter || entry.count > moonShooter.count) moonShooter = { ...entry }
		}
	}
	return { moonShooter, moonShots, handsPlayed }
}
