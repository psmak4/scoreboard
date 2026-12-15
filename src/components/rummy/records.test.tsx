import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { rummyRecords } from '@/components/rummy/records'
import { RUMMY } from '@/lib/round-games'
import { addGame, addPlayer, addRound, roundGameStore } from '@/stores/round-game-store'

const store = roundGameStore(RUMMY)
const games = () => store.getState().games.values()

beforeEach(() => store.setState({ games: new Map() }))

describe('rummyRecords', () => {
	it('shows nothing until someone goes rummy', () => {
		addGame(RUMMY)
		expect(rummyRecords(games())).toEqual([])
	})

	it('counts every rummy and who went rummy most', () => {
		const id = addGame(RUMMY)
		addPlayer(RUMMY, 'Ann', id)
		addPlayer(RUMMY, 'Bob', id)
		const [ann, bob] = store.getState().games.get(id)!.players
		addRound(RUMMY, { winnerId: ann.id, points: { [bob.id]: 20 }, doubled: true }, id)
		addRound(RUMMY, { winnerId: bob.id, points: { [ann.id]: 15 } }, id)
		addRound(RUMMY, { winnerId: ann.id, points: { [bob.id]: 5 }, doubled: true }, id)

		const [record] = rummyRecords(games())
		expect(record.label).toBe('Went rummy')
		const text = renderToStaticMarkup(<>{record.value}</>).replace(/<[^>]+>/g, ' ')
		expect(text).toMatch(/2×\s+most by Ann/)
	})
})
