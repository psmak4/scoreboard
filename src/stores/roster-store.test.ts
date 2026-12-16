import { beforeEach, describe, expect, it } from 'vitest'
import { computeStats } from '@/lib/game-summary'
import { newPlayer, seatTable } from '@/lib/game-store'
import {
	addGame as addNertzGame,
	addPlayer as addNertzPlayer,
	summarizeGame as summarizeNertz,
	useNertzStore,
} from '@/stores/nertz-store'
import {
	activeProfiles,
	addGroup,
	addProfile,
	deleteProfile,
	findProfileByName,
	groupMembers,
	setArchived,
	updateGroup,
	updateProfile,
	useRosterStore,
} from '@/stores/roster-store'
import {
	addGame as addSpadesGame,
	summarizeGame as summarizeSpades,
	updateTeams,
	useSpadesStore,
} from '@/stores/spades-store'

const roster = () => useRosterStore.getState()

beforeEach(() => {
	useRosterStore.setState({ players: new Map(), groups: new Map() })
	useNertzStore.setState({ games: new Map() })
	useSpadesStore.setState({ games: new Map() })
})

describe('saved players', () => {
	it('saves, renames, archives and restores players', () => {
		const ann = addProfile({ name: '  Ann ', colorIndex: 2, emoji: '🦊' })
		expect(ann).toMatchObject({ name: 'Ann', colorIndex: 2, emoji: '🦊', archived: false })
		expect(() => addProfile({ name: 'ann', colorIndex: 0 })).toThrow('already have a player')
		expect(() => addProfile({ name: '  ', colorIndex: 0 })).toThrow('Enter a name')

		updateProfile(ann.id, { name: 'Annie', colorIndex: 4 })
		expect(roster().players.get(ann.id)).toMatchObject({ name: 'Annie', colorIndex: 4 })
		expect(roster().players.get(ann.id)?.emoji).toBeUndefined()

		setArchived(ann.id, true)
		expect(activeProfiles(roster().players)).toEqual([])
		expect(findProfileByName('annie')).toBeUndefined()
		expect(() => addProfile({ name: 'Annie', colorIndex: 0 })).toThrow('archived')

		setArchived(ann.id, false)
		expect(findProfileByName(' ANNIE ')?.id).toBe(ann.id)
	})

	it('keeps groups to saved players and hides archived members', () => {
		const ann = addProfile({ name: 'Ann', colorIndex: 0 })
		const bob = addProfile({ name: 'Bob', colorIndex: 1 })
		const cy = addProfile({ name: 'Cy', colorIndex: 2 })
		expect(() => addGroup({ name: 'Solo', playerIds: [ann.id] })).toThrow('at least two')

		const family = addGroup({ name: ' Family ', playerIds: [ann.id, bob.id, cy.id, ann.id] })
		expect(family).toMatchObject({ name: 'Family', playerIds: [ann.id, bob.id, cy.id] })
		expect(() => addGroup({ name: 'family', playerIds: [ann.id, bob.id] })).toThrow(
			'already have a group',
		)

		setArchived(bob.id, true)
		expect(groupMembers(roster().groups.get(family.id)!, roster().players)).toEqual([
			roster().players.get(ann.id),
			roster().players.get(cy.id),
		])

		deleteProfile(cy.id)
		expect(roster().groups.get(family.id)?.playerIds).toEqual([ann.id, bob.id])

		updateGroup(family.id, { name: 'Fam', playerIds: [bob.id, ann.id] })
		expect(roster().groups.get(family.id)).toMatchObject({
			name: 'Fam',
			playerIds: [bob.id, ann.id],
		})
	})
})

describe('seating saved players', () => {
	it('uses their favorite color when it is free and never seats them twice', () => {
		const table = [{ name: 'Guest', colorIndex: 2 }]
		expect(newPlayer({ name: 'Ann', colorIndex: 4, profileId: 'p-ann' }, table)).toMatchObject({
			name: 'Ann',
			colorIndex: 4,
			profileId: 'p-ann',
		})
		// Their color is taken, so they get the first free one.
		expect(
			newPlayer({ name: 'Ann', colorIndex: 2, profileId: 'p-ann' }, table).colorIndex,
		).toBe(0)
		// Guests have no profileId at all, so their saved shape is unchanged.
		expect(newPlayer('Bob', table)).not.toHaveProperty('profileId')
		expect(() =>
			newPlayer({ name: 'Annie', profileId: 'p-ann' }, [
				{ name: 'Ann', colorIndex: 0, profileId: 'p-ann' },
			]),
		).toThrow('Ann is already in this game')

		expect(
			seatTable([
				{ name: 'Ann', colorIndex: 1, profileId: 'p-ann' },
				{ name: 'Bob', colorIndex: 1 },
			]).map(({ name, colorIndex, profileId }) => ({ name, colorIndex, profileId })),
		).toEqual([
			{ name: 'Ann', colorIndex: 1, profileId: 'p-ann' },
			{ name: 'Bob', colorIndex: 0, profileId: undefined },
		])
	})

	it('keeps the name a game was played under after a rename', () => {
		const ann = addProfile({ name: 'Ann', colorIndex: 0 })
		const id = addNertzGame()
		addNertzPlayer({ name: ann.name, colorIndex: ann.colorIndex, profileId: ann.id }, id)
		updateProfile(ann.id, { name: 'Annie', colorIndex: 0 })

		const saved = useNertzStore.getState().games.get(id)!
		expect(saved.players[0]).toMatchObject({ name: 'Ann', profileId: ann.id })
		expect(summarizeNertz(saved).players[0].profileId).toBe(ann.id)
	})
})

describe('Hall of fame with saved players', () => {
	const game = (day: number, players: [string, string?][], winner: number) => {
		const seated = players.map(([name, profileId], i) => ({
			id: `${day}-${i}`,
			name,
			colorIndex: i,
			score: 0,
			...(profileId ? { profileId } : {}),
		}))
		return {
			id: `g${day}`,
			createdAt: new Date(2026, 11, day),
			updatedAt: new Date(2026, 11, day),
			players: seated,
			winnerIds: [seated[winner].id],
			progress: '',
		}
	}

	it('follows a saved player across renames and keeps guests by name', () => {
		const stats = computeStats([
			game(1, [['Sam', 'p-sam'], ['Bo']], 0),
			game(2, [['Samantha', 'p-sam'], ['bo']], 0),
			// A guest who happens to share the name is someone else.
			game(3, [['Sam'], ['Bo']], 1),
		])
		expect(stats.leaderboard).toEqual([
			{ profileId: 'p-sam', name: 'Samantha', colorIndex: 0, wins: 2, played: 2 },
			{ name: 'Bo', colorIndex: 1, wins: 1, played: 3 },
		])
	})
})

describe('Spades with saved players', () => {
	it('seats a group of four as partners across the table', () => {
		const seats = ['Ann', 'Bob', 'Cy', 'Dee'].map((name, i) => ({
			id: `p-${name}`,
			name,
			colorIndex: i,
			profileId: `p-${name}`,
		}))
		const id = addSpadesGame(seats)
		const { teams } = useSpadesStore.getState().games.get(id)!
		expect(teams.map((t) => t.players)).toEqual([
			['Ann', 'Cy'],
			['Bob', 'Dee'],
		])
		expect(teams[0].profileIds).toEqual(['p-Ann', 'p-Cy'])

		const summary = summarizeSpades(useSpadesStore.getState().games.get(id)!)
		expect(summary.players.map((p) => p.name).sort()).toEqual(['Ann + Cy', 'Bob + Dee'])
		expect(summary.players.find((p) => p.name === 'Ann + Cy')?.profileId).toBe('p-Ann+p-Cy')

		// A rematch keeps the same partnerships.
		const rematchId = addSpadesGame(summary.players)
		const again = useSpadesStore.getState().games.get(rematchId)!
		expect(again.teams.map((t) => t.profileIds).sort()).toEqual([
			['p-Ann', 'p-Cy'],
			['p-Bob', 'p-Dee'],
		])
	})

	it('links partners typed with a saved player’s name', () => {
		const ann = addProfile({ name: 'Ann', colorIndex: 0 })
		const id = addSpadesGame()
		updateTeams(
			[
				{ name: 'Team 1', players: ['ann', 'Guest'] },
				{ name: 'Team 2', players: ['', ''] },
			],
			id,
		)
		const { teams } = useSpadesStore.getState().games.get(id)!
		expect(teams[0].profileIds).toEqual([ann.id, null])
		expect(teams[1]).not.toHaveProperty('profileIds')
		expect(() =>
			updateTeams(
				[
					{ name: 'Team 1', players: ['Ann', ''] },
					{ name: 'Team 2', players: ['Ann', ''] },
				],
				id,
			),
		).toThrow('one seat')
	})
})
