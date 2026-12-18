import { describe, expect, it } from 'vitest'
import { GAMES } from '@/lib/games'

describe('game registry', () => {
	it('lists every game once, in menu order, at a unique path', () => {
		expect(GAMES.map((g) => `${g.name} ${g.path}`)).toEqual([
			'Nertz /nertz',
			'Phase 10 /phase10',
			'Golf /golf',
			'Yahtzee /yahtzee',
			'Cribbage /cribbage',
			'Spades /spades',
			'Euchre /euchre',
			'Rook /rook',
			'Hearts /hearts',
			'Uno /uno',
			'Rummy /rummy',
			'Gin Rummy /gin',
			'Rummikub /rummikub',
			'Skip-Bo /skipbo',
			'Mexican Train /mexican-train',
			'Five Crowns /five-crowns',
			'Canasta /canasta',
			'Farkle /farkle',
			'Skyjo /skyjo',
			'Qwixx /qwixx',
			'Skull King /skull-king',
			'Wild Card /wild-card',
		])
	})
})
