import { beforeEach, describe, expect, it, vi } from 'vitest'
import { track } from '@/lib/analytics'
import * as cribbage from '@/stores/cribbage-store'
import * as farkle from '@/stores/farkle-store'
import * as nertz from '@/stores/nertz-store'
import * as qwixx from '@/stores/qwixx-store'
import * as skullKing from '@/stores/skull-king-store'
import * as wildCard from '@/stores/wild-card-store'
import * as yahtzee from '@/stores/yahtzee-store'

vi.mock('@/lib/analytics', async (original) => ({
	...(await original<typeof import('@/lib/analytics')>()),
	track: vi.fn(),
}))

/** What was sent for one event, in order. */
const sent = (event: string) =>
	vi
		.mocked(track)
		.mock.calls.filter(([name]) => name === event)
		.map((call) => call[1] as unknown as Record<string, unknown>)
const rounds = () => sent('round_scored').map((props) => props.round)

/** Starts a game with Ann and Bob, and returns its id and theirs. */
const twoPlayers = (
	store: { addGame: () => string; addPlayer: (name: string, id: string) => void },
	useStore: { getState: () => { games: Map<string, { players: { id: string }[] }> } },
) => {
	const id = store.addGame()
	store.addPlayer('Ann', id)
	store.addPlayer('Bob', id)
	const [ann, bob] = useStore.getState().games.get(id)!.players
	return { id, ann: ann.id, bob: bob.id }
}

beforeEach(() => {
	vi.mocked(track).mockClear()
})

describe('round counts', () => {
	it('counts each round once, without names or scores', () => {
		const { id } = twoPlayers(nertz, nertz.useNertzStore)
		expect(rounds()).toEqual([])
		nertz.addRound([31, 10], id)
		nertz.addRound([12, 9], id)
		expect(sent('round_scored')).toEqual([
			{ game: 'nertz', players: 2, round: 1, minutes: 0 },
			{ game: 'nertz', players: 2, round: 2, minutes: 0 },
		])

		// Fixing a round, or deleting it and entering it again, isn't a new one.
		nertz.editRound(2, [13, 9], id)
		nertz.deleteRound(2, id)
		nertz.addRound([13, 9], id)
		expect(rounds()).toEqual([1, 2])

		nertz.addRound([52, 0], id)
		nertz.addRound([20, 0], id)
		expect(sent('game_finished')).toEqual([
			{ game: 'nertz', players: 2, rounds: 4, minutes: 0 },
		])
	})

	it('picks up where a game from before this visit left off', () => {
		const { id } = twoPlayers(nertz, nertz.useNertzStore)
		nertz.useNertzStore.setState(({ games }) => {
			const game = games.get(id)!
			const players = game.players.map((p) => ({ ...p, scores: [5, 5, 5] }))
			return { games: new Map(games).set(id, { ...game, rounds: 3, players }) }
		})
		nertz.addRound([1, 2], id)
		expect(rounds()).toEqual([4])
	})

	it('counts every Cribbage peg to 10, then every fifth', () => {
		const { id, ann, bob } = twoPlayers(cribbage, cribbage.useCribbageStore)
		for (let i = 0; i < 21; i++) cribbage.addPeg(i % 2 ? bob : ann, 2, id)
		expect(rounds()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20])
	})

	it('counts a Farkle or Yahtzee round when someone starts it', () => {
		const dice = twoPlayers(farkle, farkle.useFarkleStore)
		farkle.addTurn(dice.ann, 500, dice.id)
		farkle.addTurn(dice.bob, 0, dice.id)
		expect(rounds()).toEqual([1])
		farkle.addTurn(dice.ann, 300, dice.id)
		expect(rounds()).toEqual([1, 2])

		vi.mocked(track).mockClear()
		const cards = twoPlayers(yahtzee, yahtzee.useYahtzeeStore)
		yahtzee.setScore(cards.ann, 'chance', 20, cards.id)
		yahtzee.setScore(cards.bob, 'chance', 10, cards.id)
		yahtzee.setScore(cards.bob, 'ones', 3, cards.id)
		expect(rounds()).toEqual([1, 2])
	})

	it("counts Skull King's scored rounds, not its bids", () => {
		const { id } = twoPlayers(skullKing, skullKing.useSkullKingStore)
		skullKing.setBids([1, 0], id)
		expect(rounds()).toEqual([])
		skullKing.addRound(
			[
				{ bid: 1, tricks: 1 },
				{ bid: 0, tricks: 0 },
			],
			id,
		)
		expect(rounds()).toEqual([1])
	})

	it('counts the first mark on a Qwixx sheet, and nothing after', () => {
		const { id, ann } = twoPlayers(qwixx, qwixx.useQwixxStore)
		for (const penalties of [1, 2])
			qwixx.setSheet(ann, { rows: qwixx.blankSheet(), penalties }, id)
		expect(rounds()).toEqual([1])
	})

	it('never sends the name a Wild Card game was given', () => {
		const id = wildCard.addGame([], { ...wildCard.DEFAULT_SETUP, title: 'Secret game' })
		wildCard.addPlayer('Ann', id)
		wildCard.addRound([5], id)
		expect(rounds()).toEqual([1])
		expect(JSON.stringify(vi.mocked(track).mock.calls)).not.toMatch(/Secret|Ann/)
	})
})
