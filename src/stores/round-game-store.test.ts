import { beforeEach, describe, expect, it } from 'vitest'
import { roundGameRecords } from '@/components/round-game/records'
import { GIN, ROUND_GAMES, RUMMIKUB, RUMMY, UNO, scoreRound } from '@/lib/round-games'
import {
	addGame,
	playAgain,
	addPlayer,
	addRound,
	canAddPlayer,
	deletePlayer,
	editRound,
	getWinners,
	isTiedAtTarget,
	roundGameStore,
	scorePlayers,
	setGoal,
	summarizeGame,
} from '@/stores/round-game-store'

const game = (config: (typeof ROUND_GAMES)[number], id: string) =>
	roundGameStore(config).getState().games.get(id)!

beforeEach(() => {
	for (const config of ROUND_GAMES) roundGameStore(config).setState({ games: new Map() })
})

describe('scoreRound', () => {
	it('collect: the winner takes the sum, doubled for going rummy', () => {
		expect(scoreRound(UNO, { winnerId: 'a', points: { b: 20, c: 30 } })).toEqual({
			a: 50,
			b: 0,
			c: 0,
		})
		expect(scoreRound(RUMMY, { winnerId: 'a', points: { b: 20 }, doubled: true })).toEqual({
			a: 40,
			b: 0,
		})
	})

	it('zero-sum: losers pay what they hold over the winner', () => {
		expect(scoreRound(RUMMIKUB, { winnerId: 'a', points: { a: 0, b: 12, c: 5 } })).toEqual({
			a: 17,
			b: -12,
			c: -5,
		})
		expect(scoreRound(RUMMIKUB, { winnerId: 'a', points: { a: 4, b: 4, c: 10 } })).toEqual({
			a: 6,
			b: 0,
			c: -6,
		})
	})

	it('single: only the winner scores', () => {
		expect(scoreRound(GIN, { winnerId: 'a', points: { a: 25, b: 0 } })).toEqual({ a: 25, b: 0 })
	})
})

describe('Round game store', () => {
	it('keeps each game in its own store with its own default goal', () => {
		const uno = addGame(UNO)
		const kub = addGame(RUMMIKUB)
		expect(game(UNO, uno).goal).toBe(500)
		expect(game(RUMMIKUB, kub).goal).toBe(4)
		expect(roundGameStore(RUMMY).getState().games.size).toBe(0)
	})

	it('plays Uno to the target and needs an outright leader', () => {
		const id = addGame(UNO)
		addPlayer(UNO, 'Ann', id)
		addPlayer(UNO, 'Bob', id)
		const [ann, bob] = game(UNO, id).players
		setGoal(UNO, 50, id)
		addRound(UNO, { winnerId: ann.id, points: { [bob.id]: 30 } }, id)
		addPlayer(UNO, 'Cy', id)
		const cy = game(UNO, id).players[2]
		addRound(UNO, { winnerId: bob.id, points: { [ann.id]: 50, [cy.id]: 5 } }, id)
		expect(getWinners(UNO, game(UNO, id)).map((p) => p.name)).toEqual(['Bob'])
		// Fixing an old hand can leave two players level over the target: play on.
		editRound(UNO, 1, { winnerId: ann.id, points: { [bob.id]: 55 } }, id)
		expect(isTiedAtTarget(UNO, game(UNO, id))).toBe(true)
		expect(getWinners(UNO, game(UNO, id))).toEqual([])
		addRound(UNO, { winnerId: ann.id, points: { [bob.id]: 1, [cy.id]: 0 } }, id)
		expect(getWinners(UNO, game(UNO, id)).map((p) => p.name)).toEqual(['Ann'])
		expect(scorePlayers(UNO, game(UNO, id)).map((p) => [p.name, p.scores, p.total])).toEqual([
			['Ann', [55, 0, 1], 56],
			['Bob', [0, 55, 0], 55],
			['Cy', [null, 0, 0], 0],
		])
	})

	it('ends Rummikub after the set number of rounds and only lets players join first', () => {
		const id = addGame(RUMMIKUB)
		addPlayer(RUMMIKUB, 'Ann', id)
		addPlayer(RUMMIKUB, 'Bob', id)
		const [ann, bob] = game(RUMMIKUB, id).players
		setGoal(RUMMIKUB, 1, id)
		expect(() =>
			addRound(RUMMIKUB, { winnerId: ann.id, points: { [ann.id]: 9, [bob.id]: 3 } }, id),
		).toThrow('Bob has fewer tiles left')
		addRound(RUMMIKUB, { winnerId: ann.id, points: { [ann.id]: 0, [bob.id]: 3 } }, id)
		expect(canAddPlayer(RUMMIKUB, game(RUMMIKUB, id))).toBe(false)
		expect(getWinners(RUMMIKUB, game(RUMMIKUB, id)).map((p) => p.total)).toEqual([3])
		expect(() => setGoal(RUMMIKUB, 51, id)).toThrow('1 to 50')
	})

	it('only takes hands the cards allow', () => {
		const rummy = addGame(RUMMY)
		for (const name of ['Ann', 'Bob', 'Cy']) addPlayer(RUMMY, name, rummy)
		const [ann, bob, cy] = game(RUMMY, rummy).players.map((p) => p.id)
		// Only the winner goes out: everyone else holds at least one card.
		expect(() =>
			addRound(RUMMY, { winnerId: ann, points: { [bob]: 0, [cy]: 12 } }, rummy),
		).toThrow('Bob still has cards')
		// Ten cards of 10 points each is the most a hand can hold.
		expect(() =>
			addRound(RUMMY, { winnerId: ann, points: { [bob]: 101, [cy]: 12 } }, rummy),
		).toThrow('between 0 and 100')
		addRound(RUMMY, { winnerId: ann, points: { [bob]: 100, [cy]: 1 } }, rummy)

		const rk = addGame(RUMMIKUB)
		for (const name of ['Ann', 'Bob']) addPlayer(RUMMIKUB, name, rk)
		const [a, b] = game(RUMMIKUB, rk).players.map((p) => p.id)
		expect(() => addRound(RUMMIKUB, { winnerId: a, points: { [a]: 0, [b]: 0 } }, rk)).toThrow(
			'Bob still has tiles',
		)

		const gin = addGame(GIN)
		addPlayer(GIN, 'Ann', gin)
		addPlayer(GIN, 'Bob', gin)
		const ginner = game(GIN, gin).players[0].id
		// Gin against a full hand of deadwood is 25 + 100.
		expect(() => addRound(GIN, { winnerId: ginner, points: { [ginner]: 126 } }, gin)).toThrow(
			'between 0 and 125',
		)

		// Uno has 0 cards, so an Uno hand can be worth nothing.
		const uno = addGame(UNO)
		addPlayer(UNO, 'Ann', uno)
		addPlayer(UNO, 'Bob', uno)
		const [u1, u2] = game(UNO, uno).players.map((p) => p.id)
		addRound(UNO, { winnerId: u1, points: { [u2]: 0 } }, uno)
	})

	it('keeps Gin Rummy to two players and edits only who was in a hand', () => {
		const id = addGame(GIN)
		addPlayer(GIN, 'Ann', id)
		addPlayer(GIN, 'Bob', id)
		expect(() => addPlayer(GIN, 'Cy', id)).toThrow('at most 2 players')
		const [ann, bob] = game(GIN, id).players
		expect(() => addRound(GIN, { winnerId: ann.id, points: {} }, id)).toThrow(
			'Enter the points',
		)
		addRound(GIN, { winnerId: ann.id, points: { [ann.id]: 30, [bob.id]: 99 } }, id)
		expect(game(GIN, id).rounds[0].points).toEqual({ [ann.id]: 30, [bob.id]: 0 })
		editRound(GIN, 1, { winnerId: bob.id, points: { [bob.id]: 12 } }, id)
		expect(scorePlayers(GIN, game(GIN, id)).map((p) => p.total)).toEqual([0, 12])
	})

	it('removes hands a deleted player won', () => {
		const id = addGame(UNO)
		addPlayer(UNO, 'Ann', id)
		addPlayer(UNO, 'Bob', id)
		addPlayer(UNO, 'Cy', id)
		const [ann, bob, cy] = game(UNO, id).players
		addRound(UNO, { winnerId: ann.id, points: { [bob.id]: 5, [cy.id]: 5 } }, id)
		addRound(UNO, { winnerId: bob.id, points: { [ann.id]: 5, [cy.id]: 5 } }, id)
		deletePlayer(UNO, ann.id, id)
		expect(game(UNO, id).rounds).toEqual([{ winnerId: bob.id, points: { [cy.id]: 5 } }])
	})
})

describe('landing page', () => {
	const playRummikub = () => {
		const id = addGame(RUMMIKUB)
		addPlayer(RUMMIKUB, 'Ana', id)
		addPlayer(RUMMIKUB, 'Ben', id)
		const [ana, ben] = game(RUMMIKUB, id).players
		addRound(RUMMIKUB, { winnerId: ana.id, points: { [ana.id]: 0, [ben.id]: 23 } }, id)
		return { id, ana, ben }
	}

	it('summarizes a round game for its mini scoreboard', () => {
		const { id, ana, ben } = playRummikub()
		expect(summarizeGame(RUMMIKUB, game(RUMMIKUB, id))).toMatchObject({
			id,
			players: [
				{ id: ana.id, name: 'Ana', score: 23 },
				{ id: ben.id, name: 'Ben', score: -23 },
			],
			winnerIds: [],
			progress: 'Round 1 of 4 played',
		})
		expect(summarizeGame(RUMMIKUB, game(RUMMIKUB, addGame(RUMMIKUB))).progress).toBe(
			'Not started',
		)
	})

	it('names the winners once the last round is in', () => {
		const { id, ana, ben } = playRummikub()
		setGoal(RUMMIKUB, 1, id)
		expect(summarizeGame(RUMMIKUB, game(RUMMIKUB, id)).winnerIds).toEqual([ana.id])
		expect(ben.colorIndex).not.toBe(ana.colorIndex)
	})

	it('seats the same table for a rematch', () => {
		const { id } = playRummikub()
		const table = summarizeGame(RUMMIKUB, game(RUMMIKUB, id)).players
		const rematch = game(RUMMIKUB, addGame(RUMMIKUB, table))
		expect(rematch.players.map((p) => [p.name, p.colorIndex])).toEqual(
			table.map((p) => [p.name, p.colorIndex]),
		)
		expect(rematch.players[0].id).not.toBe(table[0].id)
		expect(rematch.rounds).toEqual([])
	})

	it('notes a tie for the lead at Uno’s target', () => {
		const id = addGame(UNO)
		addPlayer(UNO, 'Ann', id)
		addPlayer(UNO, 'Bob', id)
		const [ann, bob] = game(UNO, id).players
		setGoal(UNO, 50, id)
		addRound(UNO, { winnerId: ann.id, points: { [bob.id]: 30 } }, id)
		expect(summarizeGame(UNO, game(UNO, id)).progress).toBe('Hand 1 played')
		addRound(UNO, { winnerId: bob.id, points: { [ann.id]: 55 } }, id)
		editRound(UNO, 1, { winnerId: ann.id, points: { [bob.id]: 55 } }, id)
		expect(summarizeGame(UNO, game(UNO, id))).toMatchObject({
			winnerIds: [],
			progress: 'Tied after hand 2',
		})
	})

	it('keeps the biggest single round and the rounds played', () => {
		playRummikub()
		const records = roundGameRecords(
			RUMMIKUB,
			roundGameStore(RUMMIKUB).getState().games.values(),
		)
		expect(records.map((r) => r.label)).toEqual(['Biggest round', 'Rounds played'])
		expect(records[1].value).toBe(1)
		expect(roundGameRecords(RUMMIKUB, [])).toEqual([])
	})
})

describe('Round game play again', () => {
	it('keeps the players and the goal', () => {
		const id = addGame(UNO, [{ name: 'Ann' }, { name: 'Bob' }])
		setGoal(UNO, 200, id)
		const next = playAgain(UNO, id)!
		expect(game(UNO, next).goal).toBe(200)
		expect(game(UNO, next).players.map((p) => p.name)).toEqual(['Ann', 'Bob'])
		expect(game(UNO, next).rounds).toEqual([])
	})
})
