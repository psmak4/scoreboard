import {
	createGameStore,
	gameTimes,
	playAgainTable,
	newPlayer,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import { type GameSummary, newestFirst, oldestFirst } from '@/lib/game-summary'
import { joinNames } from '@/lib/player-colors'

/** The four colored rows on a Qwixx sheet, top to bottom. */
export const ROWS = [
	{ id: 'red', name: 'Red', color: 'var(--tomato)', first: 2, last: 12 },
	{ id: 'yellow', name: 'Yellow', color: 'var(--sun)', first: 2, last: 12 },
	{ id: 'green', name: 'Green', color: 'var(--mint)', first: 12, last: 2 },
	{ id: 'blue', name: 'Blue', color: 'var(--sky)', first: 12, last: 2 },
] as const

export type RowId = (typeof ROWS)[number]['id']
export type RowInfo = (typeof ROWS)[number]

/** Each row runs 2 to 12 (or 12 to 2): eleven numbers. */
export const NUMBERS_PER_ROW = 11
/** Crosses a row needs before its last number can be crossed and the row locked. */
export const CROSSES_BEFORE_LOCK = 5
/** The fewest numbers a locked row can have: five, then the last number. */
export const MIN_NUMBERS_LOCKED = CROSSES_BEFORE_LOCK + 1

/** One row of one player's sheet, as they counted it. */
export type QwixxRow = {
	/** Numbers crossed off in the row, 0 to 11. The lock isn't counted here. */
	numbers: number
	/** True when this player crossed the last number and locked the row. The lock counts as one more cross. */
	locked: boolean
}

export type QwixxSheet = Record<RowId, QwixxRow>

export type QwixxPlayer = {
	id: string
	name: string
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
	rows: QwixxSheet
	/** Penalty boxes crossed: a roll where the active player crossed nothing. */
	penalties: number
}

/** The table's house rules. Each game keeps its own, and new games copy the last one's. */
export type QwixxRules = {
	/** Points each penalty costs. */
	penaltyPoints: number
	/** Penalties that end the game. */
	penaltiesToEnd: number
	/** Locked rows that end the game. */
	locksToEnd: number
}

export type QwixxGame = QwixxRules & {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	players: QwixxPlayer[]
	/**
	 * True once the table pressed End game. It only counts while the sheets
	 * still show a way the game ends (see `endReason`), so fixing a sheet
	 * afterwards can reopen it.
	 */
	ended: boolean
}

export const DEFAULT_RULES: QwixxRules = { penaltyPoints: 5, penaltiesToEnd: 4, locksToEnd: 2 }

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 5
export const MAX_PENALTY_POINTS = 50
export const MAX_PENALTIES_TO_END = 8

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<QwixxGame>({
	name: 'scoreboard-qwixx-games',
	version: STORE_VERSION,
	isFinished: (game) => isGameOver(game),
	// Sheets don't keep rolls, so this only says whether anyone has marked theirs.
	roundsPlayed: (game) => (isBlank(game) ? 0 : 1),
})
const { getGame, updateGame } = store

export const useQwixxStore = store.useStore
export const deleteGame = store.deleteGame

export const blankSheet = (): QwixxSheet => ({
	red: { numbers: 0, locked: false },
	yellow: { numbers: 0, locked: false },
	green: { numbers: 0, locked: false },
	blue: { numbers: 0, locked: false },
})

/** The rules of the newest saved game, so a table's house rules carry over. */
const lastRules = (): QwixxRules => {
	const newest = newestFirst(useQwixxStore.getState().games.values())[0]
	if (!newest) return { ...DEFAULT_RULES }
	const { penaltyPoints, penaltiesToEnd, locksToEnd } = newest
	return { penaltyPoints, penaltiesToEnd, locksToEnd }
}

/**
 * Starts a game and returns its id, with the house rules of the last game
 * played. Pass a table (from an earlier game or a group) to seat those players.
 */
export const addGame = (table: readonly Seat[] = [], rules: QwixxRules = lastRules()) =>
	store.addGame({
		...rules,
		players: seatTable(table.slice(0, MAX_PLAYERS)).map((p) => ({
			...p,
			rows: blankSheet(),
			penalties: 0,
		})),
		ended: false,
	})

/**
 * Starts a new game with this game's players (same seats and colors, saved
 * players kept) and house rules, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	if (!game) return undefined
	const { penaltyPoints, penaltiesToEnd, locksToEnd } = game
	return addGame(playAgainTable(game.players), { penaltyPoints, penaltiesToEnd, locksToEnd })
}

export const getRow = (id: RowId): RowInfo => ROWS.find((r) => r.id === id)!

/** Crosses in a row, the lock included. */
export const rowCrosses = (row: QwixxRow) => row.numbers + (row.locked ? 1 : 0)

/** What a row with `crosses` crosses scores: 1, 3, 6, 10... up to 78 for 12. */
export const pointsFor = (crosses: number) => (crosses * (crosses + 1)) / 2

/** Crosses to points, 1 to 12, for the scoring table. */
export const POINTS_TABLE = Array.from({ length: NUMBERS_PER_ROW + 1 }, (_, i) => ({
	crosses: i + 1,
	points: pointsFor(i + 1),
}))

export const rowPoints = (row: QwixxRow) => pointsFor(rowCrosses(row))

/** Every number on a player's sheet, worked out from the crosses so it can never drift. */
export const getTotals = (player: Pick<QwixxPlayer, 'rows' | 'penalties'>, rules: QwixxRules) => {
	const rows = Object.fromEntries(
		ROWS.map((r) => [r.id, rowPoints(player.rows[r.id])]),
	) as Record<RowId, number>
	const penalty = player.penalties * rules.penaltyPoints
	const rowTotal = ROWS.reduce((sum, r) => sum + rows[r.id], 0)
	return { rows, penalty, total: rowTotal - penalty }
}

export const withTotal = (player: QwixxPlayer, rules: QwixxRules) => ({
	...player,
	total: getTotals(player, rules).total,
})

/** True when nothing has been entered on any sheet yet. */
export const isBlank = (game: QwixxGame) =>
	game.players.every(
		(p) => p.penalties === 0 && ROWS.every((r) => rowCrosses(p.rows[r.id]) === 0),
	)

/** The rows someone has locked, in sheet order. */
export const lockedRows = (game: QwixxGame): RowInfo[] =>
	ROWS.filter((r) => game.players.some((p) => p.rows[r.id].locked))

/** Who locked a row, by name. */
export const lockedBy = (game: QwixxGame, row: RowId) =>
	game.players.filter((p) => p.rows[row].locked)

export type EndReason =
	{ kind: 'locks'; rows: RowInfo[] } | { kind: 'penalties'; players: QwixxPlayer[] }

/**
 * Why the sheets say the game is over: enough rows locked, or someone took
 * their last penalty. Null while it's still going.
 */
export const endReason = (game: QwixxGame): EndReason | null => {
	const rows = lockedRows(game)
	if (rows.length >= game.locksToEnd) return { kind: 'locks', rows }
	const players = game.players.filter((p) => p.penalties >= game.penaltiesToEnd)
	if (players.length > 0) return { kind: 'penalties', players }
	return null
}

/** What ended the game, in a few words, like "Red and Blue locked". */
export const describeEnd = (reason: EndReason) =>
	reason.kind === 'locks'
		? `${joinNames(reason.rows.map((r) => r.name))} locked`
		: `${joinNames(reason.players.map((p) => p.name))} took the last penalty`

export const isGameOver = (game: QwixxGame) =>
	game.ended && game.players.length > 0 && endReason(game) !== null

/** Once the game is over, everyone with the highest total wins; ties share the win. */
export const getWinners = (game: QwixxGame) => {
	if (!isGameOver(game)) return []
	const players = game.players.map((p) => withTotal(p, game))
	const highest = Math.max(...players.map((p) => p.total))
	return players.filter((p) => p.total === highest)
}

/**
 * What's wrong with a sheet, or null when a real game could have made it.
 * Each row is crossed left to right, and its last number can only be crossed
 * (which locks it) after five others.
 */
export const sheetProblem = (
	sheet: Pick<QwixxPlayer, 'rows' | 'penalties'>,
	rules: QwixxRules,
): string | null => {
	for (const info of ROWS) {
		const { numbers, locked } = sheet.rows[info.id]
		if (!Number.isInteger(numbers) || numbers < 0 || numbers > NUMBERS_PER_ROW) {
			return `${info.name} has ${NUMBERS_PER_ROW} numbers, so cross 0 to ${NUMBERS_PER_ROW}.`
		}
		if (locked && numbers < MIN_NUMBERS_LOCKED) {
			return `Locking ${info.name} takes ${CROSSES_BEFORE_LOCK} crosses and then the ${info.last}, so at least ${MIN_NUMBERS_LOCKED} numbers.`
		}
		if (!locked && numbers > NUMBERS_PER_ROW - 1) {
			return `All ${NUMBERS_PER_ROW} numbers means the ${info.last} is crossed, and that locks ${info.name}. Turn on its lock.`
		}
	}
	const { penalties } = sheet
	if (!Number.isInteger(penalties) || penalties < 0 || penalties > rules.penaltiesToEnd) {
		return `A sheet has ${rules.penaltiesToEnd} penalty boxes, so 0 to ${rules.penaltiesToEnd} penalties.`
	}
	return null
}

const findPlayer = (id: string, playerId: string) => {
	const game = getGame(id)
	const player = game?.players.find((p) => p.id === playerId)
	if (!game || !player) throw new Error("That player isn't in this game")
	return { game, player }
}

/** Saves one player's whole sheet: crosses and locks in each row, and penalties. */
export const setSheet = (
	playerId: string,
	sheet: Pick<QwixxPlayer, 'rows' | 'penalties'>,
	id: string,
) => {
	const { game } = findPlayer(id, playerId)
	const problem = sheetProblem(sheet, game)
	if (problem) throw new Error(problem)

	const rows = Object.fromEntries(
		ROWS.map((r) => [
			r.id,
			{ numbers: sheet.rows[r.id].numbers, locked: sheet.rows[r.id].locked },
		]),
	) as QwixxSheet
	updateGame(id, (g) => ({
		...g,
		players: g.players.map((p) =>
			p.id === playerId ? { ...p, rows, penalties: sheet.penalties } : p,
		),
	}))
}

/** Ends the game, once the sheets show it's over. */
export const endGame = (id: string) => {
	const game = getGame(id)
	if (!game) return
	if (game.players.length < MIN_PLAYERS)
		throw new Error(`Qwixx needs at least ${MIN_PLAYERS} players.`)
	if (!endReason(game)) {
		throw new Error(
			`The game ends when ${game.locksToEnd === 1 ? 'a row is' : `${game.locksToEnd} rows are`} locked or someone takes their ${ordinalWord(game.penaltiesToEnd)} penalty.`,
		)
	}
	updateGame(id, (g) => ({ ...g, ended: true }))
}

/** Takes back End game, to keep playing after a mistake. */
export const reopenGame = (id: string) => updateGame(id, (g) => ({ ...g, ended: false }))

const ORDINAL_WORDS = [
	'',
	'first',
	'second',
	'third',
	'fourth',
	'fifth',
	'sixth',
	'seventh',
	'eighth',
]
const ordinalWord = (n: number) => ORDINAL_WORDS[n] ?? `${n}th`

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')
	if (game.players.length >= MAX_PLAYERS) {
		throw new Error(`Qwixx seats at most ${MAX_PLAYERS} players.`)
	}

	const player: QwixxPlayer = {
		...newPlayer(seat, game.players),
		rows: blankSheet(),
		penalties: 0,
	}
	updateGame(id, (g) => ({ ...g, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")
	updateGame(id, (g) => ({ ...g, players: g.players.filter((p) => p.id !== playerId) }))
}

/**
 * Changes the house rules. Totals are recounted from the sheets; penalties
 * can't drop below what someone has already crossed.
 */
export const setRules = (rules: QwixxRules, id: string) => {
	const game = getGame(id)
	if (!game) return
	const { penaltyPoints, penaltiesToEnd, locksToEnd } = rules
	const whole = (n: number, min: number, max: number) =>
		Number.isInteger(n) && n >= min && n <= max
	if (!whole(penaltyPoints, 0, MAX_PENALTY_POINTS)) {
		throw new Error(`A penalty costs 0 to ${MAX_PENALTY_POINTS} points.`)
	}
	if (!whole(penaltiesToEnd, 1, MAX_PENALTIES_TO_END)) {
		throw new Error(`The game can end after 1 to ${MAX_PENALTIES_TO_END} penalties.`)
	}
	if (!whole(locksToEnd, 1, ROWS.length)) {
		throw new Error(`The game can end after 1 to ${ROWS.length} locked rows.`)
	}
	const most = Math.max(0, ...game.players.map((p) => p.penalties))
	if (penaltiesToEnd < most) {
		throw new Error(
			`Someone already has ${most} penalties, so the game can't end sooner than that.`,
		)
	}
	updateGame(id, (g) => ({ ...g, penaltyPoints, penaltiesToEnd, locksToEnd }))
}

/** The landing page's view of a game: its mini scoreboard, stats and rematch table. */
export const summarizeGame = (game: QwixxGame): GameSummary => {
	const locked = lockedRows(game).length
	const reason = endReason(game)
	return {
		id: game.id,
		...gameTimes(game),
		players: game.players.map((p) => ({
			id: p.id,
			name: p.name,
			colorIndex: p.colorIndex,
			...profileField(p.profileId),
			score: getTotals(p, game).total,
		})),
		winnerIds: getWinners(game).map((p) => p.id),
		progress: isBlank(game)
			? 'Not started'
			: reason && game.ended
				? describeEnd(reason)
				: `${locked} of ${game.locksToEnd} rows locked`,
	}
}

export type QwixxRecords = {
	/** The best total on any finished sheet. */
	highScore: { name: string; colorIndex: number; score: number; createdAt: Date } | null
	/** Who has locked the most rows across every saved game, matched by saved player or name. */
	mostLocks: { name: string; colorIndex: number; count: number } | null
}

/**
 * The Qwixx-only Hall of fame records. High score counts finished games only,
 * so a half-filled sheet can't hold it. Ties go to whoever got there first.
 */
export const getRecords = (games: Iterable<QwixxGame>): QwixxRecords => {
	let highScore: QwixxRecords['highScore'] = null
	const locks = new Map<string, { name: string; colorIndex: number; count: number }>()

	for (const game of oldestFirst(games)) {
		const over = isGameOver(game)
		for (const player of game.players) {
			const score = getTotals(player, game).total
			if (over && (!highScore || score > highScore.score)) {
				highScore = {
					name: player.name,
					colorIndex: player.colorIndex,
					score,
					createdAt: game.createdAt,
				}
			}
			const count = ROWS.filter((r) => player.rows[r.id].locked).length
			if (count === 0) continue
			const key = player.profileId ?? player.name.trim().toLowerCase()
			const row = locks.get(key)
			locks.set(key, {
				name: player.name,
				colorIndex: player.colorIndex,
				count: (row?.count ?? 0) + count,
			})
		}
	}

	let mostLocks: QwixxRecords['mostLocks'] = null
	for (const row of locks.values()) {
		if (!mostLocks || row.count > mostLocks.count) mostLocks = row
	}
	return { highScore, mostLocks }
}
