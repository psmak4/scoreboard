import { v4 as uuidv4 } from 'uuid'
import { createGameStore, gameTimes, profileField, type Seat } from '@/lib/game-store'
import { type GameSummary, newestFirst } from '@/lib/game-summary'
import { withCurrentName } from '@/lib/current-names'
import { partnershipProfileField } from '@/lib/teams'
import type { CardDeck } from '@/lib/card-count'
import { findProfileByName, useRosterStore } from '@/stores/roster-store'

/**
 * How the table plays: four players as two partnerships (the classic game),
 * or two or three players each playing for themselves.
 */
export type CanastaFormat = 'partners' | 'two' | 'three'

/** One side of the table: a partnership, or a single player. */
export type CanastaSide = {
	id: string
	/** The team's name, or the player's own name when playing alone. */
	name: string
	/** Partnerships only: the two partners' names; either can be left blank. */
	partners?: [string, string]
	/** Partnerships only: the partners' saved player ids, null for a guest or blank seat. */
	partnerProfileIds?: [string | null, string | null]
	/** Single players only: their saved player id. */
	profileId?: string
	/** Which player color the side shows in, so it never shifts. */
	colorIndex: number
}

/** How a side went out this hand, if it did. */
export type GoingOut = 'none' | 'out' | 'concealed'

/**
 * The optional "count it up" helper: what a side reported for one hand. The
 * app only adds it up; players still decide what each card is worth.
 */
export type HandBreakdown = {
	/** Canastas of seven natural cards, 500 each. */
	natural: number
	/** Canastas with wild cards in them, 300 each. */
	mixed: number
	/** Red threes laid down (0 to 4): 100 each, 800 for all four. */
	redThrees: number
	out: GoingOut
	/** The point value of every card the side melded this hand. */
	melded: number
	/** The point value of the cards left in the side's hands, taken off. */
	inHand: number
}

/** What one side scored in one hand. */
export type SideHand = {
	/** The hand total as entered; can be negative. */
	points: number
	/** Set when the total was counted up with the helper. */
	breakdown?: HandBreakdown
}

/** One hand: each side's score, in the same order as `game.sides`. */
export type CanastaHand = SideHand[]

export type CanastaGame = {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	format: CanastaFormat
	sides: CanastaSide[]
	hands: CanastaHand[]
	/** The game ends after the hand where a side reaches this. */
	targetScore: number
}

export const DEFAULT_TARGET_SCORE = 5000
export const MIN_TARGET_SCORE = 500
export const MAX_TARGET_SCORE = 20000
/**
 * Every card's point value in the two-deck pack: jokers 4 × 50, deuces and aces
 * 16 × 20, kings to eights 48 × 10, sevens to fours 32 × 5, black threes 4 × 5.
 */
export const DECK_POINTS = 1180
/** 100 cards can go into canastas (not the threes), so 14 canastas at most. */
export const MAX_CANASTAS = 14

const RANK_NAMES: Record<string, string> = { A: 'Ace', K: 'King', Q: 'Queen', J: 'Jack' }

/**
 * The two-deck pack for tapping out melded cards or what's left in hand, as in
 * `DECK_POINTS`. Red threes aren't here: they're bonuses, counted on their own.
 */
export const CANASTA_DECK: CardDeck = {
	kinds: [
		{ id: 'joker', label: 'Joker', points: 50, copies: 4, highlight: true },
		{ id: '2', label: '2', points: 20, copies: 8, highlight: true, tag: 'wild' },
		...['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4'].map((rank) => ({
			id: rank,
			label: rank,
			name: RANK_NAMES[rank] ?? rank,
			points: rank === 'A' ? 20 : ['K', 'Q', 'J', '10', '9', '8'].includes(rank) ? 10 : 5,
			copies: 8,
		})),
		{
			id: 'black3',
			label: '3',
			name: 'black 3',
			plural: 'black 3s',
			points: 5,
			copies: 4,
			tag: 'black',
		},
	],
}
export const RED_THREES_IN_DECK = 4

export const NATURAL_CANASTA = 500
export const MIXED_CANASTA = 300
export const RED_THREE = 100
export const ALL_RED_THREES = 800
export const GOING_OUT = 100
export const GOING_OUT_CONCEALED = 200

/** The most one hand can be worth either way: every canasta natural, all the bonuses, every card. */
export const MAX_HAND_POINTS =
	MAX_CANASTAS * NATURAL_CANASTA + ALL_RED_THREES + GOING_OUT_CONCEALED + DECK_POINTS

/** The table every side's opening meld follows, by its score before the hand. */
export const MELD_MINIMUMS = [
	{ from: -Infinity, below: 0, minimum: 15, label: 'Below 0' },
	{ from: 0, below: 1500, minimum: 50, label: '0 to 1,495' },
	{ from: 1500, below: 3000, minimum: 90, label: '1,500 to 2,995' },
	{ from: 3000, below: Infinity, minimum: 120, label: '3,000 or more' },
] as const

/** The points a side's first meld of the hand needs, given its score going in. */
export const minimumMeld = (score: number) =>
	MELD_MINIMUMS.find((row) => score >= row.from && score < row.below)!.minimum

export const FORMATS: { format: CanastaFormat; label: string; sides: number }[] = [
	{ format: 'partners', label: '4 players · 2 teams', sides: 2 },
	{ format: 'two', label: '2 players', sides: 2 },
	{ format: 'three', label: '3 players', sides: 3 },
]

const sideCount = (format: CanastaFormat) => (format === 'three' ? 3 : 2)

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

const store = createGameStore<CanastaGame>({
	name: 'scoreboard-canasta-games',
	version: STORE_VERSION,
	isFinished: (game) => summarizeGame(game).winnerIds.length > 0,
	roundsPlayed: (game) => game.hands.length,
})
const { getGame, updateGame } = store

export const useCanastaStore = store.useStore
export const deleteGame = store.deleteGame

/** Tomato, sky and mint: three colors far apart. */
const DEFAULT_COLORS = [0, 3, 2]

const defaultSides = (format: CanastaFormat): CanastaSide[] =>
	Array.from({ length: sideCount(format) }, (_, i) => ({
		id: uuidv4(),
		colorIndex: DEFAULT_COLORS[i],
		...(format === 'partners'
			? { name: `Team ${i + 1}`, partners: ['', ''] as [string, string] }
			: { name: `Player ${i + 1}` }),
	}))

/** A seat at a new table: a side from an earlier game (by id), or a player from a group. */
type TableSeat = { id: string } & Partial<Seat>

const findSide = (id: string) =>
	newestFirst(store.useStore.getState().games.values())
		.flatMap((g) => g.sides.map((side) => ({ side, format: g.format })))
		.find(({ side }) => side.id === id)

/** A copy of a side for a new game: same names, saved players and color. */
const copySide = (side: CanastaSide): CanastaSide => ({
	...side,
	id: uuidv4(),
	...(side.partners ? { partners: [...side.partners] as [string, string] } : {}),
})

/**
 * Starts a game and returns its id. With a table from an earlier game it's a
 * rematch: same format, names and colors. With players from a group, two or
 * three play alone and four play as partners (1st and 3rd against 2nd and 4th).
 */
export const addGame = (table: readonly TableSeat[] = []) => {
	const found = table.map((seat) => findSide(seat.id))
	if (found.length >= 2 && found.every(Boolean)) {
		const format = found[0]!.format
		return store.addGame({
			format,
			sides: found.map((f) => copySide(f!.side)),
			hands: [],
			targetScore: DEFAULT_TARGET_SCORE,
		})
	}

	const seats = table.every((s) => s.name) ? table : []
	if (seats.length === 4) {
		const team = (name: string, x: number, y: number, colorIndex: number): CanastaSide => {
			const ids: [string | null, string | null] = [
				seats[x].profileId ?? null,
				seats[y].profileId ?? null,
			]
			return {
				id: uuidv4(),
				name,
				partners: [seats[x].name!, seats[y].name!],
				...(ids.some(Boolean) ? { partnerProfileIds: ids } : {}),
				colorIndex,
			}
		}
		return store.addGame({
			format: 'partners',
			sides: [team('Team 1', 0, 2, 0), team('Team 2', 1, 3, 3)],
			hands: [],
			targetScore: DEFAULT_TARGET_SCORE,
		})
	}
	if (seats.length === 2 || seats.length === 3) {
		const used = new Set<number>()
		return store.addGame({
			format: seats.length === 2 ? 'two' : 'three',
			sides: seats.map((seat, i) => {
				let colorIndex = seat.colorIndex ?? DEFAULT_COLORS[i]
				if (used.has(colorIndex)) colorIndex = DEFAULT_COLORS.find((c) => !used.has(c))!
				used.add(colorIndex)
				return {
					id: uuidv4(),
					name: seat.name!,
					...profileField(seat.profileId),
					colorIndex,
				}
			}),
			hands: [],
			targetScore: DEFAULT_TARGET_SCORE,
		})
	}

	return store.addGame({
		format: 'partners',
		sides: defaultSides('partners'),
		hands: [],
		targetScore: DEFAULT_TARGET_SCORE,
	})
}

/**
 * Starts a new game with this game's sides (same format, names, partners and
 * colors) and target, and returns its id.
 */
export const playAgain = (id: string) => {
	const game = getGame(id)
	if (!game) return undefined
	const roster = useRosterStore.getState().players
	return store.addGame({
		format: game.format,
		// A single player picked from Players shows under their current name.
		sides: game.sides.map((side) => withCurrentName(copySide(side), roster)),
		hands: [],
		targetScore: game.targetScore,
	})
}

/** A partner's name, or "Partner 1"/"Partner 2" when it was left blank. */
export const partnerName = (side: CanastaSide, seat: number) =>
	side.partners?.[seat]?.trim() || `Partner ${seat + 1}`

const hasDefaultTeamName = (side: CanastaSide) => /^team [123]$/i.test(side.name.trim())

/**
 * What a side is called on the landing page and in its Hall of fame. A team
 * that kept its default name goes by its partners ("Ann + Bob"), so wins
 * follow the people rather than "Team 1".
 */
export const sideLabel = (side: CanastaSide) => {
	const partners = (side.partners ?? []).map((p) => p.trim()).filter(Boolean)
	return hasDefaultTeamName(side) && partners.length > 0 ? partners.join(' + ') : side.name
}

/** What red threes are worth: 100 each, 800 for all four, and against you if you never melded. */
export const redThreeValue = (count: number, melded: boolean) => {
	const value = count === 4 ? ALL_RED_THREES : count * RED_THREE
	return melded ? value : -value
}

/** Whether a side got anything down this hand, so its red threes count for it. */
export const hasMelded = (b: HandBreakdown) =>
	b.melded > 0 || b.natural > 0 || b.mixed > 0 || b.out !== 'none'

/** Each part of a counted-up hand, and the total it comes to. */
export const breakdownParts = (b: HandBreakdown) => {
	const parts = {
		canastas: b.natural * NATURAL_CANASTA + b.mixed * MIXED_CANASTA,
		redThrees: redThreeValue(b.redThrees, hasMelded(b)),
		out: b.out === 'concealed' ? GOING_OUT_CONCEALED : b.out === 'out' ? GOING_OUT : 0,
		melded: b.melded,
		inHand: -b.inHand,
	}
	return {
		...parts,
		total: parts.canastas + parts.redThrees + parts.out + parts.melded + parts.inHand,
	}
}

export const breakdownTotal = (b: HandBreakdown) => breakdownParts(b).total

/** "2 natural · 1 mixed · went out": a short note on a counted-up hand. */
export const breakdownNote = (b: HandBreakdown) =>
	[
		b.natural > 0 && `${b.natural} natural`,
		b.mixed > 0 && `${b.mixed} mixed`,
		b.redThrees > 0 &&
			`${b.redThrees} red ${b.redThrees === 1 ? 'three' : 'threes'}${hasMelded(b) ? '' : ' against'}`,
		b.out === 'out' && 'went out',
		b.out === 'concealed' && 'went out concealed',
	]
		.filter(Boolean)
		.join(' · ')

export type SideResult = {
	/** Points this hand. */
	points: number
	/** Running score after this hand. */
	total: number
	/** What the side needed to open this hand, from its score going in. */
	minimum: number
}

/** Every hand's result for each side, in order, with running totals. */
export const scoreGame = (game: CanastaGame): SideResult[][] =>
	game.sides.map((_, s) => {
		let total = 0
		return game.hands.map((hand) => {
			const minimum = minimumMeld(total)
			const points = hand[s]?.points ?? 0
			total += points
			return { points, total, minimum }
		})
	})

/** Each side's current score, what it needs to open next hand, and its last hand. */
export const getStandings = (game: CanastaGame) => {
	const results = scoreGame(game)
	return game.sides.map((side, s) => {
		const last = results[s].at(-1)
		const total = last?.total ?? 0
		return { side, total, minimum: minimumMeld(total), lastPoints: last?.points }
	})
}

/**
 * The game ends after the hand where any side reaches the target, and the
 * highest score wins. A tie for the lead keeps play going.
 */
export const getWinner = (game: CanastaGame): CanastaSide | null => {
	if (game.hands.length === 0) return null
	const standings = getStandings(game)
	const best = Math.max(...standings.map((s) => s.total))
	if (best < game.targetScore) return null
	const leaders = standings.filter((s) => s.total === best)
	return leaders.length === 1 ? leaders[0].side : null
}

export const isGameOver = (game: CanastaGame) => getWinner(game) !== null

/**
 * A partnership of two saved players counts as the same team in the Hall of
 * fame whatever it's called, and whichever seat each partner took.
 */
const sideProfileField = (side: CanastaSide) => {
	if (!side.partners) return profileField(side.profileId)
	return partnershipProfileField(side.partnerProfileIds)
}

/** One saved game as the landing page sees it: each side is a "player". */
export const summarizeGame = (game: CanastaGame): GameSummary => {
	const standings = getStandings(game)
	const winner = getWinner(game)
	const hands = game.hands.length
	const best = Math.max(...standings.map((s) => s.total))
	const tiedAtTarget =
		best >= game.targetScore && standings.filter((s) => s.total === best).length > 1

	return {
		id: game.id,
		...gameTimes(game),
		players: standings.map(({ side, total }) => ({
			id: side.id,
			name: sideLabel(side),
			colorIndex: side.colorIndex,
			...sideProfileField(side),
			score: total,
		})),
		winnerIds: winner ? [winner.id] : [],
		progress:
			hands === 0
				? `To ${game.targetScore.toLocaleString('en-US')} · Not started`
				: tiedAtTarget
					? `Tied after hand ${hands}`
					: `Hand ${hands} played`,
	}
}

/** What the setup dialog sends: the format plus each side's names. */
export type SetupForm = {
	format: CanastaFormat
	sides: { name: string; partners: [string, string] }[]
}

/**
 * Changes who's playing. Names can change any time; the format (and so the
 * number of sides) only before the first hand.
 */
export const updateSetup = ({ format, sides }: SetupForm, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (format !== game.format && game.hands.length > 0) {
		throw new Error('The table is set once the first hand is scored.')
	}
	if (sides.length !== sideCount(format)) throw new Error('Fill in every seat.')

	const isTeams = format === 'partners'
	const trimmed = sides.map((s) => ({
		name: s.name.trim(),
		partners: s.partners.map((p) => p.trim()) as [string, string],
	}))
	trimmed.forEach((s, i) => {
		if (s.name === '') throw new Error(isTeams ? 'Give each team a name.' : 'Enter a name.')
		const clash = trimmed.findIndex((o) => o.name.toLowerCase() === s.name.toLowerCase())
		if (clash !== i) {
			throw new Error(
				isTeams ? 'The two teams need different names.' : `${s.name} is already playing.`,
			)
		}
	})

	// A name matching a saved player links them, so their wins follow them.
	type Linked =
		| { name: string; profileId?: string; partners?: undefined; ids?: undefined }
		| { name: string; partners: [string, string]; ids: [string | null, string | null] }
	const linked = trimmed.map((s): Linked => {
		if (!isTeams) {
			return { name: s.name, profileId: findProfileByName(s.name)?.id }
		}
		const ids = s.partners.map((name) => (name ? (findProfileByName(name)?.id ?? null) : null))
		if (ids[0] && ids[0] === ids[1])
			throw new Error(`${s.partners[0]} can't partner themselves.`)
		return { name: s.name, partners: s.partners, ids: ids as [string | null, string | null] }
	})
	const allIds = linked
		.flatMap((s) => (s.ids ? s.ids : [s.profileId]))
		.filter(Boolean) as string[]
	if (new Set(allIds).size !== allIds.length) {
		throw new Error('Each saved player can only sit in one seat.')
	}

	updateGame(id, (g) => {
		const colors = g.sides.map((s) => s.colorIndex)
		const sidesOut: CanastaSide[] = linked.map((s, i) => {
			const colorIndex =
				colors[i] ?? DEFAULT_COLORS.find((c) => !colors.includes(c)) ?? DEFAULT_COLORS[i]
			const sideId = g.sides[i]?.id ?? uuidv4()
			if (s.ids) {
				return {
					id: sideId,
					name: s.name,
					partners: s.partners,
					...(s.ids.some(Boolean) ? { partnerProfileIds: s.ids } : {}),
					colorIndex,
				}
			}
			return { id: sideId, name: s.name, ...profileField(s.profileId), colorIndex }
		})
		return { ...g, format, sides: sidesOut }
	})
}

const isWhole = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max

const validateBreakdown = (b: HandBreakdown, name: string) => {
	if (
		!isWhole(b.natural, MAX_CANASTAS) ||
		!isWhole(b.mixed, MAX_CANASTAS) ||
		b.natural + b.mixed > MAX_CANASTAS
	) {
		throw new Error(`${name} can have 0 to ${MAX_CANASTAS} canastas in all.`)
	}
	if (!isWhole(b.redThrees, RED_THREES_IN_DECK)) {
		throw new Error(`${name} can have 0 to ${RED_THREES_IN_DECK} red threes.`)
	}
	if (b.out !== 'none' && b.natural + b.mixed === 0) {
		throw new Error(`${name} needs at least one canasta to go out.`)
	}
	if (!['none', 'out', 'concealed'].includes(b.out)) {
		throw new Error(`Pick how ${name} went out.`)
	}
	for (const [value, what] of [
		[b.melded, 'melded cards'],
		[b.inHand, 'cards left in hand'],
	] as const) {
		if (!isWhole(value, DECK_POINTS) || value % 5 !== 0) {
			throw new Error(
				`${name}'s ${what} must be 0 to ${DECK_POINTS.toLocaleString()}, in steps of 5.`,
			)
		}
	}
}

/** Throws a message to show the user if the hand can't be saved. */
const validateHand = (hand: CanastaHand, game: CanastaGame) => {
	if (hand.length !== game.sides.length) throw new Error('Enter a score for every side.')

	hand.forEach((sideHand, s) => {
		const name = game.sides[s].name
		const { points, breakdown } = sideHand
		if (!Number.isInteger(points)) {
			throw new Error(`Enter ${name}'s hand total as a whole number.`)
		}
		if (Math.abs(points) > MAX_HAND_POINTS) {
			throw new Error(
				`${name}'s hand can't be worth more than ${MAX_HAND_POINTS.toLocaleString()} either way.`,
			)
		}
		if (points % 5 !== 0) {
			throw new Error(`${name}'s hand total must be a multiple of 5. Every card is.`)
		}
		if (breakdown) {
			validateBreakdown(breakdown, name)
			if (breakdownTotal(breakdown) !== points) {
				throw new Error(`${name}'s hand total doesn't match the count.`)
			}
		}
	})

	const wentOut = hand.filter((h) => h.breakdown && h.breakdown.out !== 'none')
	if (wentOut.length > 1) throw new Error('Only one side can go out in a hand.')

	// The two packs hold only so many, whoever ends up with them.
	const counted = hand.flatMap((h) => (h.breakdown ? [h.breakdown] : []))
	const redThrees = counted.reduce((sum, b) => sum + b.redThrees, 0)
	if (redThrees > RED_THREES_IN_DECK) {
		throw new Error(`There are only ${RED_THREES_IN_DECK} red threes between all the sides.`)
	}
	const canastas = counted.reduce((sum, b) => sum + b.natural + b.mixed, 0)
	if (canastas > MAX_CANASTAS) {
		throw new Error(`There's only room for ${MAX_CANASTAS} canastas between all the sides.`)
	}
}

export const addHand = (hand: CanastaHand, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error('This game is already over')

	validateHand(hand, game)
	updateGame(id, (g) => ({ ...g, hands: [...g.hands, hand] }))
}

/** Replaces hand `number` (1-based). */
export const editHand = (number: number, hand: CanastaHand, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	validateHand(hand, game)
	updateGame(id, (g) => ({
		...g,
		hands: g.hands.map((h, i) => (i === number - 1 ? hand : h)),
	}))
}

/** Removes hand `number` (1-based); later hands move up. */
export const deleteHand = (number: number, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (number < 1 || number > game.hands.length) throw new Error("That hand doesn't exist")

	updateGame(id, (g) => ({ ...g, hands: g.hands.filter((_, i) => i !== number - 1) }))
}

export const setTargetScore = (targetScore: number, id: string) => {
	if (
		!Number.isInteger(targetScore) ||
		targetScore < MIN_TARGET_SCORE ||
		targetScore > MAX_TARGET_SCORE
	) {
		throw new Error(
			`Enter a whole number from ${MIN_TARGET_SCORE.toLocaleString('en-US')} to ${MAX_TARGET_SCORE.toLocaleString('en-US')}.`,
		)
	}

	updateGame(id, (g) => ({ ...g, targetScore }))
}

export type CanastaRecords = {
	/** The most points one side scored in a single hand, over every saved game. */
	bestHand: { name: string; points: number } | null
	/** Canastas logged with the count-up helper. */
	natural: number
	mixed: number
}

/** Canasta-only Hall of fame records across every saved game, finished or not. */
export const computeRecords = (games: Iterable<CanastaGame>): CanastaRecords => {
	let bestHand: CanastaRecords['bestHand'] = null
	let natural = 0
	let mixed = 0

	for (const game of games) {
		for (const hand of game.hands) {
			hand.forEach((sideHand, s) => {
				const side = game.sides[s]
				if (!side) return
				if (!bestHand || sideHand.points > bestHand.points) {
					bestHand = { name: sideLabel(side), points: sideHand.points }
				}
				natural += sideHand.breakdown?.natural ?? 0
				mixed += sideHand.breakdown?.mixed ?? 0
			})
		}
	}

	return { bestHand, natural, mixed }
}
