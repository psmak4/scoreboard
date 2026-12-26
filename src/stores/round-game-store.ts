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
import {
	GIN_BOX_BONUS,
	GIN_GAME_BONUS,
	GIN_SHUTOUT_GAME_BONUS,
	ROUND_GAMES,
	configFor,
	scoreRound,
	type RoundEntry,
	type RoundGameConfig,
	type RoundGameKey,
	type ScoringMode,
} from '@/lib/round-games'

export type RoundPlayer = {
	id: string
	name: string
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

export type RoundGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	players: RoundPlayer[]
	/** Every hand scored so far, in order, as it was entered. */
	rounds: RoundEntry[]
	/** The target score, or the number of hands for games that end after a set count. */
	goal: number
	/**
	 * Games whose config has `handsMode` can count hands won instead of
	 * points. Missing means points.
	 */
	mode?: ScoringMode
}

/** How a new game is set up: its scoring mode and goal, e.g. carried over from the last game. */
export type RoundGameSetup = Pick<RoundGame, 'goal' | 'mode'>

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

const makeStore = (config: RoundGameConfig) =>
	createGameStore<RoundGame>({
		name: `scoreboard-${config.key}-games`,
		version: STORE_VERSION,
		isFinished: (game) => summarizeGame(config, game).winnerIds.length > 0,
		roundsPlayed: (game) => game.rounds.length,
	})

const STORES = Object.fromEntries(ROUND_GAMES.map((c) => [c.key, makeStore(c)])) as Record<
	RoundGameKey,
	ReturnType<typeof makeStore>
>

/** The store hook for one game: `const useStore = roundGameStore(UNO)`. */
export const roundGameStore = (config: RoundGameConfig) => STORES[config.key].useStore

const getGame = (config: RoundGameConfig, id: string) => STORES[config.key].getGame(id)

const updateGame = (config: RoundGameConfig, id: string, update: (game: RoundGame) => RoundGame) =>
	STORES[config.key].updateGame(id, update)

/**
 * Starts a game and returns its id. Pass a table (from an earlier game) to
 * seat the same players, in the same colors, for a rematch, and a setup to
 * play with the same scoring mode and goal.
 */
export const addGame = (
	config: RoundGameConfig,
	table: readonly Seat[] = [],
	setup?: RoundGameSetup,
) => {
	const mode = config.handsMode && setup?.mode === 'hands' ? 'hands' : undefined
	const { goal } = configFor(config, mode)
	const wanted = setup?.goal
	const valid =
		wanted !== undefined && Number.isInteger(wanted) && wanted >= goal.min && wanted <= goal.max
	return STORES[config.key].addGame({
		players: seatTable(table.slice(0, config.maxPlayers)),
		rounds: [],
		goal: valid ? wanted : goal.default,
		...(mode ? { mode } : {}),
	})
}

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept), scoring mode and goal, and returns its id.
 */
export const playAgain = (config: RoundGameConfig, id: string) => {
	const game = getGame(config, id)
	return (
		game && addGame(config, playAgainTable(game.players), { goal: game.goal, mode: game.mode })
	)
}

/**
 * How the most recently played game was set up, so the next one plays the same way.
 * Only for games that offer more than one scoring mode.
 */
export const lastSetup = (
	config: RoundGameConfig,
	games: Iterable<RoundGame>,
): RoundGameSetup | undefined => {
	if (!config.handsMode) return undefined
	let newest: RoundGame | undefined
	for (const g of games) if (!newest || g.updatedAt > newest.updatedAt) newest = g
	return newest && { goal: newest.goal, mode: newest.mode }
}

/**
 * Switches a game between counting points and counting hands won, before the
 * first hand. The goal resets to the new mode's default.
 */
export const setMode = (config: RoundGameConfig, mode: ScoringMode, id: string) => {
	const game = getGame(config, id)
	if (!game) return
	if (!config.handsMode) throw new Error(`${config.name} only keeps score in points.`)
	if ((game.mode ?? 'points') === mode) return
	if (game.rounds.length > 0) {
		throw new Error(`The scoring can only change before the first ${config.handWord}.`)
	}
	const { goal } = configFor(config, mode)
	updateGame(config, id, (g) => {
		const next = { ...g, goal: goal.default }
		if (mode === 'hands') next.mode = 'hands'
		else delete next.mode
		return next
	})
}

export const deleteGame = (config: RoundGameConfig, id: string) => STORES[config.key].deleteGame(id)

/** Everyone's per-hand scores and totals, in seat order. */
export const scorePlayers = (base: RoundGameConfig, game: RoundGame): ScoredPlayer[] => {
	const config = configFor(base, game.mode)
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
export const getWinners = (base: RoundGameConfig, game: RoundGame): ScoredPlayer[] => {
	const config = configFor(base, game.mode)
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
export const isTiedAtTarget = (base: RoundGameConfig, game: RoundGame) => {
	const config = configFor(base, game.mode)
	if (config.goal.kind !== 'target') return false
	const players = scorePlayers(config, game)
	return players.some((p) => p.total >= game.goal) && getWinners(config, game).length === 0
}

export const isGameOver = (config: RoundGameConfig, game: RoundGame) =>
	getWinners(config, game).length > 0

/** One line of Gin Rummy's final tally: hand points plus the end-of-game bonuses. */
export type GinTallyRow = ScoredPlayer & { boxBonus: number; gameBonus: number; final: number }

/**
 * Gin Rummy's final tally once someone has won: each player adds a box bonus
 * per hand won, and the winner adds the game bonus (doubled for a shutout, when
 * the loser never scored).
 */
export const ginFinalTally = (players: ScoredPlayer[], winnerId: string) => {
	const shutout = players.some((p) => p.id !== winnerId && p.total === 0)
	const rows: GinTallyRow[] = players.map((p) => {
		const boxBonus = p.handsWon * GIN_BOX_BONUS
		const gameBonus =
			p.id === winnerId ? (shutout ? GIN_SHUTOUT_GAME_BONUS : GIN_GAME_BONUS) : 0
		return { ...p, boxBonus, gameBonus, final: p.total + boxBonus + gameBonus }
	})
	return { rows, shutout }
}

export const addPlayer = (base: RoundGameConfig, seat: string | Seat, id: string) => {
	const game = getGame(base, id)
	if (!game) return
	const config = configFor(base, game.mode)
	if (isGameOver(config, game)) throw new Error('This game is already over')

	if (game.players.length >= config.maxPlayers) {
		throw new Error(`${config.name} is for at most ${config.maxPlayers} players.`)
	}
	// In a set-length game, someone who skipped hands would be behind for good,
	// and in Gin Rummy the two players are fixed; either way, join before hand 1.
	if (game.rounds.length > 0 && (config.goal.kind === 'rounds' || config.maxPlayers === 2)) {
		throw new Error(`Players can only join before the first ${config.handWord} is scored.`)
	}

	const player: RoundPlayer = newPlayer(seat, game.players)

	updateGame(config, id, (g) => ({ ...g, players: [...g.players, player] }))
}

/** True when players can still be added to this game. */
export const canAddPlayer = (base: RoundGameConfig, game: RoundGame) => {
	const config = configFor(base, game.mode)
	return (
		!isGameOver(config, game) &&
		game.players.length < config.maxPlayers &&
		(game.rounds.length === 0 || (config.goal.kind === 'target' && config.maxPlayers > 2))
	)
}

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
const validateRound = (base: RoundGameConfig, round: RoundEntry, game: RoundGame) => {
	const config = configFor(base, game.mode)
	if (game.players.length < config.minPlayers) {
		throw new Error(`Add at least ${config.minPlayers} players first.`)
	}
	if (!game.players.some((p) => p.id === round.winnerId)) {
		throw new Error(
			config.entry === 'single'
				? 'Pick who scored.'
				: config.entry === 'stockpile' || config.entry === 'tally'
					? 'Pick who emptied their stockpile.'
					: 'Pick who went out.',
		)
	}

	const values = Object.values(round.points)
	if (values.some((v) => !Number.isInteger(v))) {
		throw new Error('Enter whole numbers only.')
	}
	if (values.some((v) => v < 0 || v > config.maxPoints)) {
		throw new Error(`Each number must be between 0 and ${config.maxPoints}.`)
	}

	const minLeft = config.minLeft ?? 0
	if (minLeft > 0 && config.entry !== 'single' && config.entry !== 'tally') {
		const empty = game.players.find(
			(p) => p.id !== round.winnerId && p.id in round.points && round.points[p.id] < minLeft,
		)
		if (empty) {
			throw new Error(
				config.entry === 'stockpile'
					? `${empty.name} still has cards in their stockpile, or they'd have won. Enter at least 1.`
					: config.entry === 'zero-sum'
						? `Only one player goes out, so ${empty.name} still has tiles. Enter at least 1.`
						: `Only one player goes out, so ${empty.name} still has cards. Enter at least 1.`,
			)
		}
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
const cleanRound = (base: RoundGameConfig, round: RoundEntry, game: RoundGame): RoundEntry => {
	const config = configFor(base, game.mode)
	const points: Record<string, number> = {}
	for (const p of game.players) {
		// Gin Rummy keeps the loser in with 0, so they still count as dealt in;
		// a hands-won tally keeps everyone in with 0.
		if ((config.entry === 'single' && p.id !== round.winnerId) || config.entry === 'tally') {
			points[p.id] = 0
			continue
		}
		if ((config.entry === 'collect' || config.entry === 'stockpile') && p.id === round.winnerId)
			continue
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

export const setGoal = (base: RoundGameConfig, goal: number, id: string) => {
	const game = getGame(base, id)
	if (!game) return
	const config = configFor(base, game.mode)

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

/**
 * The landing page's view of a game: its mini scoreboard, stats and rematch
 * table. A finished Gin Rummy game shows its final tally, bonuses included.
 */
export const summarizeGame = (base: RoundGameConfig, game: RoundGame): GameSummary => {
	const config = configFor(base, game.mode)
	const played = game.rounds.length
	const word = config.handWord
	const capital = word.charAt(0).toUpperCase() + word.slice(1)
	const players = scorePlayers(config, game)
	const winners = getWinners(config, game)
	const finals =
		config.key === 'gin' && winners.length === 1
			? new Map(ginFinalTally(players, winners[0].id).rows.map((r) => [r.id, r.final]))
			: undefined
	return {
		id: game.id,
		...gameTimes(game),
		players: players.map(({ id, name, colorIndex, profileId, total }) => ({
			id,
			name,
			colorIndex,
			...profileField(profileId),
			score: finals?.get(id) ?? total,
		})),
		winnerIds: winners.map((p) => p.id),
		progress:
			played === 0
				? config.entry === 'tally'
					? `Not started · first to ${game.goal} ${word}s`
					: 'Not started'
				: isTiedAtTarget(config, game)
					? `Tied after ${word} ${played}`
					: config.goal.kind === 'rounds'
						? `${capital} ${played} of ${game.goal} played`
						: config.entry === 'tally'
							? `${capital} ${played} played · first to ${game.goal} ${word}s`
							: `${capital} ${played} played`,
	}
}
