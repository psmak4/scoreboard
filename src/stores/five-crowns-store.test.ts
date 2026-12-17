import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPlayer,
	addRound,
	maxRoundScore,
	cardsForRound,
	currentRound,
	dealOrder,
	deleteLastRound,
	deletePlayer,
	editRound,
	getRecords,
	getWinners,
	isGameOver,
	rankLabel,
	roundCount,
	setRounds,
	setupLabel,
	summarizeGame,
	useFiveCrownsStore,
	wildName,
} from '@/stores/five-crowns-store'

const game = (id: string) => useFiveCrownsStore.getState().games.get(id)!

/** Scores `n` rounds where the first player always goes out. */
const playRounds = (id: string, n: number, others = 10) => {
	for (let i = 0; i < n; i++) {
		addRound(
			game(id).players.map((_, p) => (p === 0 ? 0 : others)),
			id,
		)
	}
}

beforeEach(() => {
	useFiveCrownsStore.setState({ games: new Map() })
})

describe('Five Crowns rounds', () => {
	it('deals 3 cards with 3s wild up to 13 cards with kings wild', () => {
		const full = { firstCards: 3, lastCards: 13 }
		expect(roundCount(full)).toBe(11)
		expect(dealOrder(full).map(rankLabel)).toEqual([
			'3',
			'4',
			'5',
			'6',
			'7',
			'8',
			'9',
			'10',
			'J',
			'Q',
			'K',
		])
		expect(wildName(cardsForRound(full, 9))).toBe('Jacks')
		expect(setupLabel(full)).toBe('3s to Kings')
	})

	it('can count down from kings', () => {
		const down = { firstCards: 13, lastCards: 3 }
		expect(roundCount(down)).toBe(11)
		expect(cardsForRound(down, 1)).toBe(13)
		expect(cardsForRound(down, 11)).toBe(3)
		expect(setupLabel(down)).toBe('Kings down to 3s')
	})
})

describe('Five Crowns store', () => {
	it('plays all 11 rounds and the lowest total wins', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		expect(currentRound(game(id))).toBe(1)
		playRounds(id, 10)
		expect(isGameOver(game(id))).toBe(false)
		expect(currentRound(game(id))).toBe(11)
		addRound([25, 0], id)
		expect(isGameOver(game(id))).toBe(true)
		expect(currentRound(game(id))).toBeNull()
		expect(game(id).players.map((p) => p.total)).toEqual([25, 100])
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
		expect(() => addRound([0, 0], id)).toThrow('already over')
	})

	it('shares a tie for the lowest total', () => {
		const id = addGame([], { firstCards: 3, lastCards: 4 })
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		addRound([0, 12, 30], id)
		addRound([12, 0, 0], id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('only takes scores a hand can make', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		expect(() => addRound([0], id)).toThrow('every player')
		expect(() => addRound([0, 1.5], id)).toThrow('whole-number')
		// Three cards are worth 150 at most: three jokers.
		expect(maxRoundScore(3)).toBe(150)
		expect(() => addRound([0, 151], id)).toThrow('more than 150 with 3 cards')
		expect(() => addRound([0, 2], id)).toThrow('lowest card is a 3')
		expect(() => addRound([-10, 0], id)).toThrow('below 0')
		expect(() => addRound([5, 7], id)).toThrow('Somebody went out')
		addRound([0, 150], id)
		// Others can go out on their last turn too.
		addRound([0, 0], id)
		expect(game(id).players.map((p) => p.total)).toEqual([0, 150])
		// Thirteen cards: six jokers and seven wilds.
		expect(maxRoundScore(13)).toBe(440)
	})

	it('seats 1 to 7 players, all before the first round', () => {
		const id = addGame()
		addPlayer('Solo', id)
		addRound([20], id)
		expect(() => addPlayer('Late', id)).toThrow('before the first round')

		const big = addGame()
		for (const name of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) addPlayer(name, big)
		expect(() => addPlayer('H', big)).toThrow('at most 7')
	})

	it('keeps totals in step with edits and deleting the last round', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addRound([0, 9], id)
		addRound([14, 0], id)
		editRound(1, [3, 0], id)
		expect(game(id).players.map((p) => p.total)).toEqual([17, 0])
		deleteLastRound(id)
		expect(game(id).roundsPlayed).toBe(1)
		expect(game(id).players[0]).toMatchObject({ scores: [3], total: 3 })
		expect(() => editRound(2, [0, 0], id)).toThrow("doesn't exist")
		deleteLastRound(id)
		expect(() => deleteLastRound(id)).toThrow('No rounds')
	})

	it('drops the rounds played when the last player leaves', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addRound([4], id)
		deletePlayer(game(id).players[0].id, id)
		expect(game(id).roundsPlayed).toBe(0)
	})
})

describe('Five Crowns setup', () => {
	it('plays a shorter game when asked', () => {
		const id = addGame([], { firstCards: 9, lastCards: 13 })
		addPlayer('Ann', id)
		expect(summarizeGame(game(id)).progress).toBe('5 rounds · Not started')
		playRounds(id, 5)
		expect(isGameOver(game(id))).toBe(true)
	})

	it('rejects card counts outside 3 to 13', () => {
		expect(() => addGame([], { firstCards: 2, lastCards: 13 })).toThrow('3 to 13')
		const id = addGame()
		expect(() => setRounds({ firstCards: 3, lastCards: 14 }, id)).toThrow('3 to 13')
	})

	it('changes anything before the deal, only the end once rounds are scored', () => {
		const id = addGame()
		addPlayer('Ann', id)
		setRounds({ firstCards: 13, lastCards: 3 }, id)
		expect(cardsForRound(game(id), 1)).toBe(13)
		setRounds({ firstCards: 3, lastCards: 13 }, id)
		playRounds(id, 3)
		expect(() => setRounds({ firstCards: 4, lastCards: 13 }, id)).toThrow(
			'only the last round can change',
		)
		// Rounds 1 to 3 dealt 3, 4 and 5 cards, so ending at 5s (or later) keeps them.
		expect(() => setRounds({ firstCards: 3, lastCards: 4 }, id)).toThrow()
		setRounds({ firstCards: 3, lastCards: 7 }, id)
		expect(roundCount(game(id))).toBe(5)
		setRounds({ firstCards: 3, lastCards: 5 }, id)
		expect(isGameOver(game(id))).toBe(true)
	})
})

describe('Five Crowns landing page', () => {
	it('summarizes progress with the wild card', () => {
		const id = addGame()
		expect(summarizeGame(game(id))).toMatchObject({
			progress: '11 rounds · Not started',
			winnerIds: [],
		})
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		playRounds(id, 8)
		expect(summarizeGame(game(id)).progress).toBe('Round 9 of 11 · Jacks wild')
		playRounds(id, 3)
		const done = summarizeGame(game(id))
		expect(done.progress).toBe('11 rounds played')
		expect(done.winnerIds).toEqual([game(id).players[0].id])
		expect(done.players.map((p) => p.score)).toEqual([0, 110])
	})

	it('seats the same table in a rematch with the same rounds', () => {
		const first = addGame([], { firstCards: 13, lastCards: 3 })
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		addRound([0, 40], first)
		const table = game(first).players
		const id = addGame(table, game(first))
		expect(game(id)).toMatchObject({ firstCards: 13, lastCards: 3, roundsPlayed: 0 })
		expect(game(id).players.map((p) => [p.name, p.colorIndex, p.total])).toEqual([
			['Ann', 0, 0],
			['Bob', 1, 0],
		])
		expect(game(id).players[0].id).not.toBe(table[0].id)
	})

	it('finds the lowest full-game win and counts rounds gone out', () => {
		expect(getRecords([])).toEqual({ bestGame: null, wentOut: 0, roundsPlayed: 0 })
		const full = addGame()
		addPlayer('Ann', full)
		addPlayer('Bob', full)
		playRounds(full, 11, 5)
		// A short game with a lower winning total doesn't count for the record.
		const short = addGame([], { firstCards: 3, lastCards: 3 })
		addPlayer('Cy', short)
		addRound([0], short)
		const records = getRecords(useFiveCrownsStore.getState().games.values())
		expect(records.bestGame).toEqual({ name: 'Ann', colorIndex: 0, score: 0 })
		expect(records.roundsPlayed).toBe(12)
		expect(records.wentOut).toBe(12)
	})
})
