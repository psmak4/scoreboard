import { beforeEach, describe, expect, it } from 'vitest'
import {
	DEFAULT_RULES,
	POINTS_TABLE,
	addGame,
	addPlayer,
	blankSheet,
	deletePlayer,
	endGame,
	endReason,
	getRecords,
	getTotals,
	getWinners,
	isGameOver,
	playAgain,
	reopenGame,
	setRules,
	setSheet,
	sheetProblem,
	summarizeGame,
	useQwixxStore,
	type QwixxSheet,
} from '@/stores/qwixx-store'

const game = (id: string) => useQwixxStore.getState().games.get(id)!

const sheet = (rows: Partial<QwixxSheet>, penalties = 0) => ({
	rows: { ...blankSheet(), ...rows },
	penalties,
})

const twoPlayers = () => {
	const id = addGame()
	addPlayer('Ann', id)
	addPlayer('Bob', id)
	const [ann, bob] = game(id).players
	return { id, ann: ann.id, bob: bob.id }
}

beforeEach(() => {
	useQwixxStore.setState({ games: new Map() })
})

describe('Qwixx scoring', () => {
	it('scores each row on the triangle table, the lock counting as a cross', () => {
		expect(POINTS_TABLE.map((r) => r.points)).toEqual([
			1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78,
		])
		const totals = getTotals(
			sheet(
				{
					red: { numbers: 6, locked: true },
					yellow: { numbers: 3, locked: false },
					green: { numbers: 11, locked: true },
					blue: { numbers: 0, locked: false },
				},
				2,
			),
			DEFAULT_RULES,
		)
		expect(totals.rows).toEqual({ red: 28, yellow: 6, green: 78, blue: 0 })
		expect(totals.penalty).toBe(10)
		expect(totals.total).toBe(102)
	})

	it('uses the game’s penalty value', () => {
		expect(getTotals(sheet({}, 3), { ...DEFAULT_RULES, penaltyPoints: 10 }).total).toBe(-30)
	})
})

describe('impossible sheets', () => {
	it('needs five crosses and the last number to lock a row', () => {
		expect(sheetProblem(sheet({ red: { numbers: 5, locked: true } }), DEFAULT_RULES)).toMatch(
			/at least 6/,
		)
		expect(sheetProblem(sheet({ red: { numbers: 6, locked: true } }), DEFAULT_RULES)).toBeNull()
	})

	it('locks a row whose last number is crossed', () => {
		expect(
			sheetProblem(sheet({ blue: { numbers: 11, locked: false } }), DEFAULT_RULES),
		).toMatch(/locks Blue/)
		expect(
			sheetProblem(sheet({ blue: { numbers: 10, locked: false } }), DEFAULT_RULES),
		).toBeNull()
	})

	it('keeps crosses and penalties on the sheet', () => {
		expect(sheetProblem(sheet({ red: { numbers: 12, locked: true } }), DEFAULT_RULES)).toMatch(
			/0 to 11/,
		)
		expect(
			sheetProblem(sheet({ red: { numbers: -1, locked: false } }), DEFAULT_RULES),
		).not.toBeNull()
		expect(sheetProblem(sheet({}, 5), DEFAULT_RULES)).toMatch(/0 to 4 penalties/)
	})

	it('refuses to save an impossible sheet', () => {
		const { id, ann } = twoPlayers()
		expect(() => setSheet(ann, sheet({ red: { numbers: 3, locked: true } }), id)).toThrow()
		expect(game(id).players[0].rows.red).toEqual({ numbers: 0, locked: false })
	})
})

describe('ending a game', () => {
	it('ends once two rows are locked and the table presses End game', () => {
		const { id, ann, bob } = twoPlayers()
		expect(() => endGame(id)).toThrow(/2 rows are locked/)

		setSheet(
			ann,
			sheet({ red: { numbers: 7, locked: true }, yellow: { numbers: 4, locked: false } }),
			id,
		)
		expect(endReason(game(id))).toBeNull()
		setSheet(bob, sheet({ blue: { numbers: 6, locked: true } }, 1), id)
		expect(endReason(game(id))).toMatchObject({ kind: 'locks' })
		expect(isGameOver(game(id))).toBe(false)

		endGame(id)
		expect(isGameOver(game(id))).toBe(true)
		expect(game(id).completedAt).toBeInstanceOf(Date)
		// Ann: red 8 crosses = 36, yellow 4 = 10. Bob: blue 7 = 28, minus 5.
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
		expect(summarizeGame(game(id))).toMatchObject({
			progress: 'Red & Blue locked',
			winnerIds: [ann],
		})
		expect(() => addPlayer('Cat', id)).toThrow(/over/)
	})

	it('ends on someone’s fourth penalty', () => {
		const { id, bob } = twoPlayers()
		setSheet(bob, sheet({}, 4), id)
		expect(endReason(game(id))).toMatchObject({ kind: 'penalties' })
		endGame(id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
	})

	it('reopens when a fix takes away the ending', () => {
		const { id, bob } = twoPlayers()
		setSheet(bob, sheet({}, 4), id)
		endGame(id)
		setSheet(bob, sheet({}, 3), id)
		expect(isGameOver(game(id))).toBe(false)
		expect(game(id).completedAt).toBeUndefined()
		setSheet(bob, sheet({}, 4), id)
		expect(isGameOver(game(id))).toBe(true)
		reopenGame(id)
		expect(isGameOver(game(id))).toBe(false)
	})

	it('shares a tied win', () => {
		const { id, ann, bob } = twoPlayers()
		setSheet(ann, sheet({ red: { numbers: 6, locked: true } }), id)
		setSheet(bob, sheet({ green: { numbers: 6, locked: true } }), id)
		endGame(id)
		expect(getWinners(game(id))).toHaveLength(2)
	})
})

describe('players and rules', () => {
	it('seats two to five', () => {
		const { id, ann } = twoPlayers()
		addPlayer('Cat', id)
		addPlayer('Dee', id)
		addPlayer('Eve', id)
		expect(() => addPlayer('Fay', id)).toThrow(/at most 5/)
		deletePlayer(ann, id)
		expect(game(id).players).toHaveLength(4)
	})

	it('needs two players to end', () => {
		const id = addGame()
		addPlayer('Ann', id)
		setSheet(game(id).players[0].id, sheet({}, 4), id)
		expect(() => endGame(id)).toThrow(/at least 2/)
	})

	it('changes house rules, and new games and rematches copy them', () => {
		const { id, bob } = twoPlayers()
		setSheet(bob, sheet({}, 3), id)
		expect(() => setRules({ ...DEFAULT_RULES, penaltiesToEnd: 2 }, id)).toThrow(/already has 3/)
		setRules({ penaltyPoints: 10, penaltiesToEnd: 3, locksToEnd: 1 }, id)
		expect(endReason(game(id))).toMatchObject({ kind: 'penalties' })
		expect(game(addGame())).toMatchObject({ penaltyPoints: 10, locksToEnd: 1 })
		const again = playAgain(id)!
		expect(game(again).players.map((p) => p.name)).toEqual(['Ann', 'Bob'])
		expect(game(again).players[1].penalties).toBe(0)
		expect(game(again).penaltiesToEnd).toBe(3)
	})
})

describe('records', () => {
	it('keeps the high score from finished games and counts locks everywhere', () => {
		const { id, ann, bob } = twoPlayers()
		setSheet(ann, sheet({ red: { numbers: 9, locked: true } }), id)
		setSheet(bob, sheet({ green: { numbers: 6, locked: true } }), id)
		const other = twoPlayers()
		setSheet(other.ann, sheet({ blue: { numbers: 6, locked: true } }), other.id)

		expect(getRecords(useQwixxStore.getState().games.values())).toMatchObject({
			highScore: null,
			mostLocks: { name: 'Ann', count: 2 },
		})
		endGame(id)
		expect(getRecords(useQwixxStore.getState().games.values()).highScore).toMatchObject({
			name: 'Ann',
			score: 55,
		})
	})
})
