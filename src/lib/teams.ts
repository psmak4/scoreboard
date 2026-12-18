import { v4 as uuidv4 } from 'uuid'
import type { Seat } from '@/lib/game-store'
import { findProfileByName } from '@/stores/roster-store'

/**
 * A team of two partners, for partnership games like Spades and Euchre.
 * Partners sit across from each other.
 */
export type Team = {
	id: string
	name: string
	/** The two partners' names; either can be left blank. */
	players: [string, string]
	/**
	 * The partners' saved player ids, lined up with `players`; null for a
	 * guest or a blank seat. Missing on games from before saved players.
	 */
	profileIds?: [string | null, string | null]
	/** Which player color the team shows in, so it never shifts. */
	colorIndex: number
}

/** What the Teams dialog edits. */
export type TeamNames = { name: string; players: [string, string] }

export const newTeam = (
	name: string,
	colorIndex: number,
	players: [string, string] = ['', ''],
	profileIds?: [string | null, string | null],
): Team => ({
	id: uuidv4(),
	name,
	players,
	...(profileIds?.some(Boolean) ? { profileIds } : {}),
	colorIndex,
})

/** Fresh copies of two teams for a new game: same names, partners and colors. */
export const copyTeams = ([a, b]: readonly [Team, Team]): [Team, Team] => [
	newTeam(a.name, a.colorIndex, [...a.players], a.profileIds),
	newTeam(b.name, b.colorIndex, [...b.players], b.profileIds),
]

/**
 * A seat at the table: a team from an earlier game, looked up by its id for a
 * rematch, or one of four players picked from a group.
 */
export type TableSeat = { id: string } & Partial<Seat>

/**
 * The two teams for a new game. Given the two teams of an earlier game (found
 * with `findTeam`), it's a rematch: same names, partners and colors. Given four
 * players in seat order, partners sit across, so 1st + 3rd play 2nd + 4th.
 * Otherwise two blank teams.
 */
export const seatTeams = (
	table: readonly TableSeat[],
	findTeam: (id: string) => Team | undefined,
): [Team, Team] => {
	const [a, b] = table.map((seat) => findTeam(seat.id))
	if (a && b) return copyTeams([a, b])

	const seats = table.length === 4 && table.every((s) => s.name) ? table : null
	if (seats) {
		const teamOf = (name: string, colorIndex: number, x: number, y: number) =>
			newTeam(
				name,
				colorIndex,
				[seats[x].name!, seats[y].name!],
				[seats[x].profileId ?? null, seats[y].profileId ?? null],
			)
		return [teamOf('Team 1', 0, 0, 2), teamOf('Team 2', 3, 1, 3)]
	}

	// Tomato and sky: the two player colors furthest apart.
	return [newTeam('Team 1', 0), newTeam('Team 2', 3)]
}

/** A partner's name, or "Partner 1"/"Partner 2" when it was left blank. */
export const seatName = (team: Team, seat: number) =>
	team.players[seat]?.trim() || `Partner ${seat + 1}`

/**
 * The four seats in order around the table. Partners sit across, so the deal
 * goes Team 1, Team 2, Team 1's partner, Team 2's partner.
 */
const SEATS = [
	[0, 0],
	[1, 0],
	[0, 1],
	[1, 1],
] as const

/**
 * Who deals hand `index` (counting from 0, plus however far the deal was
 * passed), or null until all four partners have names. The deal passes to the
 * left after every hand.
 */
export const dealerAt = (teams: readonly [Team, Team], index: number) => {
	if (teams.some((team) => team.players.some((p) => p.trim() === ''))) return null
	const [t, s] = SEATS[index % 4]
	return { team: t, name: seatName(teams[t], s) }
}

/** "Ann & Bob", or nothing when neither partner has a name yet. */
export const partnersLabel = (team: Team) =>
	team.players
		.map((p) => p.trim())
		.filter(Boolean)
		.join(' & ')

/** True while a team still has its starting "Team 1"/"Team 2" name. */
const hasDefaultName = (team: Team) => /^team [12]$/i.test(team.name.trim())

/**
 * What a team is called on the landing page and in its Hall of fame. A team
 * that kept its default name goes by its partners instead ("Ann + Bob"), so
 * wins follow the people rather than "Team 1".
 */
export const teamLabel = (team: Team) => {
	const partners = team.players.map((p) => p.trim()).filter(Boolean)
	return hasDefaultName(team) && partners.length > 0 ? partners.join(' + ') : team.name
}

/**
 * A partnership of two saved players counts as the same team in the Hall of
 * fame whatever it's called, and whichever seat each partner took.
 */
export const partnershipField = (team: Team) => partnershipProfileField(team.profileIds)

/**
 * The Hall of fame id for two partners, when both are saved players: their
 * ids sorted and joined, so either seating counts as the same partnership.
 */
export const partnershipProfileField = (ids: readonly (string | null | undefined)[] | undefined) =>
	ids?.[0] && ids[1] ? { profileId: [ids[0], ids[1]].sort().join('+') } : {}

/**
 * Checks new team and partner names and returns the two teams renamed.
 * A partner whose name matches a saved player is linked to them. Throws a
 * message to show the user if the names don't work.
 */
export const renameTeams = (teams: [Team, Team], names: readonly TeamNames[]): [Team, Team] => {
	const trimmed = names.map((t) => ({
		name: t.name.trim(),
		players: t.players.map((p) => p.trim()) as [string, string],
	}))
	if (trimmed.some((t) => t.name === '')) throw new Error('Give each team a name.')
	if (trimmed[0].name.toLowerCase() === trimmed[1].name.toLowerCase()) {
		throw new Error('The two teams need different names.')
	}

	const linked = trimmed.map((t) => {
		const profileIds = t.players.map((name) => findProfileByName(name)?.id ?? null) as [
			string | null,
			string | null,
		]
		if (profileIds[0] && profileIds[0] === profileIds[1]) {
			throw new Error(`${t.players[0]} can't partner themselves.`)
		}
		return { ...t, profileIds }
	})
	const allIds = linked.flatMap((t) => t.profileIds).filter(Boolean)
	if (new Set(allIds).size !== allIds.length) {
		throw new Error('Each saved player can only sit in one seat.')
	}

	return teams.map((team, t) => {
		const { profileIds: _old, ...rest } = team
		const { profileIds, ...fields } = linked[t]
		return { ...rest, ...fields, ...(profileIds.some(Boolean) ? { profileIds } : {}) }
	}) as [Team, Team]
}
