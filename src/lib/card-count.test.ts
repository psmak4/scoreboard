import { describe, expect, it } from 'vitest'
import {
	addCard,
	cardCount,
	cardTotal,
	deckProblem,
	poolCounts,
	removeCard,
	worstHand,
	type CardDeck,
} from '@/lib/card-count'
import { RUMMY } from '@/lib/round-games'
import { CANASTA_DECK, DECK_POINTS } from '@/stores/canasta-store'
import {
	fiveCrownsDeck,
	JOKER_POINTS,
	maxRoundScore,
	MAX_CARDS,
	MIN_CARDS,
	WILD_POINTS,
} from '@/stores/five-crowns-store'
import { MAX_ROUND_POINTS, PHASE10_DECK, POINTS_STEP } from '@/stores/phase10-store'

const kind = (deck: CardDeck, id: string) => {
	const k = deck.kinds.find((c) => c.id === id)
	if (!k) throw new Error(`no ${id}`)
	return k
}

describe('card counting', () => {
	const deck: CardDeck = {
		kinds: [
			{ id: 'A', label: 'A', name: 'Ace', points: 1, copies: 2 },
			{ id: 'K', label: 'K', name: 'King', points: 10, copies: 4 },
		],
		maxCards: 3,
	}

	it('adds up the tapped cards', () => {
		expect(cardTotal(deck, { A: 2, K: 1 })).toBe(12)
		expect(cardCount({ A: 2, K: 1 })).toBe(3)
		expect(cardTotal(deck, {})).toBe(0)
	})

	it('adds and removes one card at a time', () => {
		const one = addCard(deck, {}, {}, kind(deck, 'K'))
		expect(one).toEqual({ K: 1 })
		expect(removeCard({ K: 2 }, 'K')).toEqual({ K: 1 })
		expect(removeCard({ K: 1 }, 'K')).toEqual({})
	})

	it('stops at the hand size', () => {
		expect(addCard(deck, { K: 3 }, { K: 3 }, kind(deck, 'A'))).toMatch(/at most 3 cards/)
	})

	it('stops when the deck runs out, counting every hand', () => {
		expect(addCard(deck, { A: 2 }, { A: 2 }, kind(deck, 'A'))).toBe('The deck only has 2 Aces.')
		// Another hand already holds both aces.
		expect(addCard(deck, {}, { A: 2 }, kind(deck, 'A'))).toBe(
			'The deck only has 2 Aces between all the hands.',
		)
	})

	it('pools hands and spots ones that break the deck', () => {
		expect(poolCounts([{ A: 1 }, null, { A: 1, K: 2 }])).toEqual({ A: 2, K: 2 })
		expect(deckProblem(deck, [{ A: 1 }, { A: 1 }])).toBeNull()
		expect(deckProblem(deck, [{ A: 2 }, { A: 1 }])).toMatch(/only has 2 Aces/)
		expect(deckProblem(deck, [{ K: 4 }])).toMatch(/at most 3 cards/)
	})
})

describe('game decks', () => {
	it('Five Crowns: wilds 20, jokers 50, the rest face value, no more than dealt', () => {
		const deck = fiveCrownsDeck(12)
		expect(deck.maxCards).toBe(12)
		expect(kind(deck, '12').points).toBe(WILD_POINTS)
		expect(kind(deck, '13').points).toBe(13)
		expect(kind(deck, '3').points).toBe(3)
		expect(kind(deck, 'joker').points).toBe(JOKER_POINTS)
		// 116 cards: 5 suits × 2 × 11 ranks + 6 jokers.
		expect(deck.kinds.reduce((n, k) => n + k.copies, 0)).toBe(116)
	})

	it('Five Crowns: the worst tapped hand matches the highest score allowed', () => {
		for (let cards = MIN_CARDS; cards <= MAX_CARDS; cards++) {
			expect(worstHand(fiveCrownsDeck(cards))).toBe(maxRoundScore(cards))
		}
	})

	it('Phase 10: 108 cards, fives all the way, worst hand is the cap', () => {
		expect(PHASE10_DECK.kinds.reduce((n, k) => n + k.copies, 0)).toBe(108)
		expect(PHASE10_DECK.kinds.every((k) => k.points % POINTS_STEP === 0)).toBe(true)
		expect(worstHand(PHASE10_DECK)).toBe(MAX_ROUND_POINTS)
	})

	it('Rummy: one 52-card deck, ten cards at most, worth up to its cap', () => {
		const deck = RUMMY.cards
		if (!deck) throw new Error('Rummy should offer cards')
		expect(deck.kinds.reduce((n, k) => n + k.copies, 0)).toBe(52)
		expect(kind(deck, 'A').points).toBe(1)
		expect(kind(deck, 'Q').points).toBe(10)
		expect(worstHand(deck)).toBe(RUMMY.maxPoints)
	})

	it('Canasta: the pack minus red threes adds up to the deck total', () => {
		expect(cardTotal(CANASTA_DECK, poolCounts([]))).toBe(0)
		const everything = Object.fromEntries(CANASTA_DECK.kinds.map((k) => [k.id, k.copies]))
		expect(cardTotal(CANASTA_DECK, everything)).toBe(DECK_POINTS)
		expect(cardCount(everything)).toBe(104)
		expect(CANASTA_DECK.kinds.every((k) => k.points % 5 === 0)).toBe(true)
	})
})
