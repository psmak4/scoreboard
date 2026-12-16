import { createGameStore, gameTimes } from '@/lib/game-store'
import type { GameSummary } from '@/lib/game-summary'
import {
	copyTeams,
	partnershipField,
	renameTeams,
	seatName,
	seatTeams,
	teamLabel,
	type TableSeat,
	type Team,
	type TeamNames,
} from '@/lib/teams'

/** Euchre is played by two teams of two partners. */
export type EuchreTeam = Team

/** How a hand went for the team that called trump. */
export type EuchreOutcome = 'made' | 'march' | 'loner' | 'euchred'

/** What each outcome is worth. Standard rules are 1, 2, 4 and 2; tables can change them. */
export type EuchreScoring = Record<EuchreOutcome, number>

/**
 * One hand, as the table logged it: which team called trump and how it went,
 * or just the points each team got (for anything else your table scores).
 * Outcome hands are worth whatever the game's `scoring` says, so changing the
 * point values re-scores them; typed-in points never change.
 */
export type EuchreHand =
	| { caller: 0 | 1; outcome: EuchreOutcome }
	| { caller?: undefined; outcome: 'points'; points: [number, number] }

export type EuchreGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	teams: [EuchreTeam, EuchreTeam]
	hands: EuchreHand[]
	/** The game ends once a team reaches this many points. */
	targetScore: number
	scoring: EuchreScoring
	/** Which seat dealt the first hand (0 to 3, around the table). */
	firstDealer: number
}

export const DEFAULT_TARGET_SCORE = 10
export const MIN_TARGET_SCORE = 1
export const MAX_TARGET_SCORE = 100
export const DEFAULT_SCORING: EuchreScoring = { made: 1, march: 2, loner: 4, euchred: 2 }
export const MAX_OUTCOME_POINTS = 20
/** Typed-in points for one team in one hand. */
export const MIN_HAND_POINTS = -20
export const MAX_HAND_POINTS = 20

export const OUTCOMES: readonly EuchreOutcome[] = ['made', 'march', 'loner', 'euchred']

export const OUTCOME_LABELS: Record<EuchreOutcome, string> = {
	made: 'Made it',
	march: 'March',
	loner: 'Loner march',
	euchred: 'Euchred',
}

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<EuchreGame>({
	name: 'scoreboard-euchre-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
})
const { getGame, updateGame } = store

export const useEuchreStore = store.useStore
export const deleteGame = store.deleteGame

const newestFirst = () =>
	[...store.useStore.getState().games.values()].sort(
		(a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
	)

/** Finds a team by id in any saved game, newest game first. */
const findTeam = (id: string) =>
	newestFirst()
		.flatMap((g) => g.teams)
		.find((team) => team.id === id)

/**
 * Starts a game and returns its id. Pass a table (the two teams from an
 * earlier game) for a rematch: same teams, colors, target and point values.
 * Four players from a group sit 1st + 3rd against 2nd + 4th.
 */
export const addGame = (table: readonly TableSeat[] = []) => {
	const teams = seatTeams(table, findTeam)
	const earlier = newestFirst().find((g) =>
		g.teams.some((team) => table.some((seat) => seat.id === team.id)),
	)

	return store.addGame({
		teams,
		hands: [],
		targetScore: earlier?.targetScore ?? DEFAULT_TARGET_SCORE,
		scoring: { ...(earlier?.scoring ?? DEFAULT_SCORING) },
		firstDealer: 0,
	})
}

/**
 * Starts a new game with this game's teams (same names, partners and colors)
 * and rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return (
		game &&
		store.addGame({
			teams: copyTeams(game.teams),
			hands: [],
			targetScore: game.targetScore,
			scoring: { ...game.scoring },
			firstDealer: 0,
		})
	)
}

/** The points each team got from one hand, in team order. */
export const handPoints = (hand: EuchreHand, scoring: EuchreScoring): [number, number] => {
	if (hand.outcome === 'points') return hand.points
	const points: [number, number] = [0, 0]
	if (hand.outcome === 'euchred') points[1 - hand.caller] = scoring.euchred
	else points[hand.caller] = scoring[hand.outcome]
	return points
}

/** Every hand's points for each team, with running totals. */
export const scoreGame = (game: EuchreGame) => {
	const totals: [number, number] = [0, 0]
	return game.hands.map((hand) => {
		const points = handPoints(hand, game.scoring)
		totals[0] += points[0]
		totals[1] += points[1]
		return { points, totals: [...totals] as [number, number] }
	})
}

/** Each team's current score and what it got last hand. */
export const getStandings = (game: EuchreGame) => {
	const results = scoreGame(game)
	const last = results.at(-1)
	return game.teams.map((team, t) => ({
		team,
		total: last?.totals[t] ?? 0,
		lastPoints: last?.points[t],
	}))
}

/**
 * The game ends once a team reaches the target. If both get there on the same
 * hand (only possible with typed-in points) the higher score wins; tied, play goes on.
 */
export const getWinner = (game: EuchreGame): EuchreTeam | null => {
	if (game.hands.length === 0) return null
	const [a, b] = getStandings(game)
	if (Math.max(a.total, b.total) < game.targetScore || a.total === b.total) return null
	return a.total > b.total ? a.team : b.team
}

export const isGameOver = (game: EuchreGame) => getWinner(game) !== null

/**
 * The four seats in order around the table. Partners sit across, so the deal
 * goes Team 1, Team 2, Team 1's partner, Team 2's partner.
 */
const SEATS = [
	[0, 0],
	[1, 0],
	[0, 1],
	[1, 1],
] as const

/**
 * Who deals the next hand, or null until all four partners have names. The
 * deal passes to the left after every hand.
 */
export const nextDealer = (game: EuchreGame) => {
	if (game.teams.some((team) => team.players.some((p) => p.trim() === ''))) return null
	const [t, s] = SEATS[(game.firstDealer + game.hands.length) % 4]
	return { team: t, name: seatName(game.teams[t], s) }
}

/** Moves the deal one seat to the left, for when the table started somewhere else. */
export const passDeal = (id: string) => {
	updateGame(id, (g) => ({ ...g, firstDealer: (g.firstDealer + 1) % 4 }))
}

export const summarizeGame = (game: EuchreGame): GameSummary => {
	const standings = getStandings(game)
	const winner = getWinner(game)
	const hands = game.hands.length
	const leadersTied = standings[0].total === standings[1].total
	const reachedTarget = standings.some((s) => s.total >= game.targetScore)

	return {
		id: game.id,
		...gameTimes(game),
		players: standings.map(({ team, total }) => ({
			id: team.id,
			name: teamLabel(team),
			colorIndex: team.colorIndex,
			...partnershipField(team),
			score: total,
		})),
		winnerIds: winner ? [winner.id] : [],
		progress:
			hands === 0
				? `To ${game.targetScore} · Not started`
				: reachedTarget && leadersTied
					? `Tied after hand ${hands}`
					: `Hand ${hands} played`,
	}
}

export const updateTeams = (names: readonly TeamNames[], id: string) => {
	const game = getGame(id)
	if (!game) return
	const teams = renameTeams(game.teams, names)
	updateGame(id, (g) => ({ ...g, teams }))
}

const isHandPoints = (n: number) =>
	Number.isInteger(n) && n >= MIN_HAND_POINTS && n <= MAX_HAND_POINTS

/** Throws a message to show the user if the hand can't be logged. */
const validateHand = (hand: EuchreHand) => {
	if (hand.outcome === 'points') {
		if (!hand.points.every(isHandPoints)) {
			throw new Error(
				`Points must be whole numbers from ${MIN_HAND_POINTS} to ${MAX_HAND_POINTS}.`,
			)
		}
		if (hand.points.every((n) => n === 0)) {
			throw new Error('Give at least one team some points.')
		}
		return
	}
	if (hand.caller !== 0 && hand.caller !== 1) throw new Error('Pick the team that called trump.')
	if (!OUTCOMES.includes(hand.outcome)) throw new Error('Pick how the hand went.')
}

/** Only the fields a hand needs, so a form's leftovers never get saved. */
const cleanHand = (hand: EuchreHand): EuchreHand =>
	hand.outcome === 'points'
		? { outcome: 'points', points: [hand.points[0], hand.points[1]] }
		: { caller: hand.caller, outcome: hand.outcome }

export const addHand = (hand: EuchreHand, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')

	validateHand(hand)
	updateGame(id, (g) => ({ ...g, hands: [...g.hands, cleanHand(hand)] }))
}

/** Replaces hand `number` (1-based). */
export const editHand = (number: number, hand: EuchreHand, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	validateHand(hand)
	updateGame(id, (g) => ({
		...g,
		hands: g.hands.map((h, i) => (i === number - 1 ? cleanHand(hand) : h)),
	}))
}

/** Removes hand `number` (1-based); later hands move up. */
export const deleteHand = (number: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	updateGame(id, (g) => ({ ...g, hands: g.hands.filter((_, i) => i !== number - 1) }))
}

/**
 * Sets the target and what each outcome is worth. New point values re-score
 * every logged outcome in this game; typed-in points stay as they were.
 */
export const setRules = (
	{ targetScore, scoring }: { targetScore: number; scoring: EuchreScoring },
	id: string,
) => {
	if (
		!Number.isInteger(targetScore) ||
		targetScore < MIN_TARGET_SCORE ||
		targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(`Play to a whole number from ${MIN_TARGET_SCORE} to ${MAX_TARGET_SCORE}.`)
	}
	for (const outcome of OUTCOMES) {
		const n = scoring[outcome]
		if (!Number.isInteger(n) || n < 0 || n > MAX_OUTCOME_POINTS) {
			throw new Error(
				`${OUTCOME_LABELS[outcome]} must be worth a whole number from 0 to ${MAX_OUTCOME_POINTS}.`,
			)
		}
	}

	updateGame(id, (g) => ({
		...g,
		targetScore,
		scoring: {
			made: scoring.made,
			march: scoring.march,
			loner: scoring.loner,
			euchred: scoring.euchred,
		},
	}))
}

export type EuchreRecords = {
	/** Loner marches over every saved game, and the team with the most. */
	loners: { count: number; leader: string | null }
	/** Hands where the callers got euchred, and the team that set them the most. */
	euchres: { count: number; leader: string | null }
}

/** The label with the highest count, or null on a tie for the most. */
const topOf = (counts: Map<string, number>) => {
	const sorted = [...counts].sort((a, b) => b[1] - a[1])
	if (sorted.length === 0 || sorted[1]?.[1] === sorted[0][1]) return null
	return sorted[0][0]
}

/** Euchre-only Hall of fame records across every saved game, finished or not. */
export const computeRecords = (games: Iterable<EuchreGame>): EuchreRecords => {
	const loners = new Map<string, number>()
	const euchres = new Map<string, number>()
	let lonerCount = 0
	let euchreCount = 0

	for (const game of games) {
		for (const hand of game.hands) {
			if (hand.outcome === 'loner') {
				lonerCount += 1
				const label = teamLabel(game.teams[hand.caller])
				loners.set(label, (loners.get(label) ?? 0) + 1)
			} else if (hand.outcome === 'euchred') {
				euchreCount += 1
				const label = teamLabel(game.teams[1 - hand.caller])
				euchres.set(label, (euchres.get(label) ?? 0) + 1)
			}
		}
	}

	return {
		loners: { count: lonerCount, leader: topOf(loners) },
		euchres: { count: euchreCount, leader: topOf(euchres) },
	}
}
