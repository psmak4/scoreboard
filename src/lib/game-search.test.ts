import { describe, expect, it } from 'vitest'
import { matchesSearch } from '@/lib/game-search'
import { GAMES } from '@/lib/games'

const find = (query: string) => GAMES.filter((g) => matchesSearch(g, query)).map((g) => g.name)

describe('home page game search', () => {
	it('matches every game when empty', () => {
		expect(find('')).toHaveLength(GAMES.length)
		expect(find('  ')).toHaveLength(GAMES.length)
	})

	it('ignores case, spaces and punctuation', () => {
		expect(find('skipbo')).toEqual(['Skip-Bo'])
		expect(find('PHASE 10')).toEqual(['Phase 10'])
		expect(find('mexican-train')).toEqual(['Mexican Train'])
	})

	it('matches other names', () => {
		expect(find('dominoes')).toEqual(['Mexican Train'])
		expect(find('yatzy')).toEqual(['Yahtzee'])
		expect(find('10,000')).toEqual(['Farkle'])
		expect(find('nerts')).toEqual(['Nertz'])
	})

	it('matches part of a name', () => {
		expect(find('rum')).toEqual(['Rummy', 'Gin Rummy', 'Rummikub'])
	})
})

describe('game categories', () => {
	it('puts the dice and tile games in their own groups', () => {
		const names = (category: string) =>
			GAMES.filter((g) => g.category === category).map((g) => g.name)
		expect(names('dice')).toEqual(['Yahtzee', 'Farkle', 'Qwixx'])
		expect(names('tiles')).toEqual(['Rummikub', 'Mexican Train'])
		expect(names('other')).toEqual(['Wild Card'])
		expect(names('cards')).toHaveLength(GAMES.length - 6)
	})
})
