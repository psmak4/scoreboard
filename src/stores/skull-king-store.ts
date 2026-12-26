import {
	createGameStore,
	gameTimes,
	newPlayer,
	playAgainTable,
	profileField,
	seatTable,
	type Seat,
} from '@/lib/game-store'
import { type GameSummary, oldestFirst } from '@/lib/game-summary'

/**
 * Bonus cards a player captured in one round, as counted at the table. They
 * only pay when the bid was made (Rascal's scoring: half when off by one).
 */
export type SkullKingBonus = {
	/** Yellow, purple and green 14s captured, 10 each. */
	fourteens?: number
	/** The black (Jolly Roger) 14 captured, 20. */
	black14?: boolean
	/** Mermaids captured with a pirate, 20 each. */
	mermaids?: number
	/** Pirates (the Tigress too, played as a pirate) captured with the Skull King, 30 each. */
	pirates?: number
	/** The Skull King captured with a mermaid, 40. */
	skullKing?: boolean
	/** Loot alliances (expansion cards), 20 each when both partners make their bids. */
	loot?: number
}

/** One player's round: what they bid, how many tricks they took and any bonuses. */
export type SkullKingEntry = {
	bid: number
	tricks: number
	bonus?: SkullKingBonus
	/** Rascal's scoring with cannonballs on: they bet the closed fist (15 a card, exact or nothing). */
	cannonball?: boolean
}

export type SkullKingPlayer = {
	id: string
	name: string
	/** One entry per round played, so `rounds[i]` is round i + 1. */
	rounds: SkullKingEntry[]
	/** Which player color they got when they joined, so it never shifts. */
	colorIndex: number
	/** Their saved player id, when picked from Players; guests have none. */
	profileId?: string
}

/** How the rounds deal: the rulebook's standard ten rounds or one of its variants. */
export type DealId = 'classic' | 'even' | 'brawl' | 'skirmish' | 'barrage' | 'whirlpool' | 'bedtime'

/** Skull King's own scoring, or Rascal's (a round's worth is set by the cards, not the bid). */
export type ScoringId = 'skull-king' | 'rascal'

export type SkullKingSetup = {
	deal: DealId
	scoring: ScoringId
	/** Rascal's scoring only: players may bet a cannonball (15 a card, exact bids only). */
	cannonball: boolean
	/** The Loot, Kraken and White Whale cards are in the deck. */
	expansion: boolean
}

export type SkullKingGame = SkullKingSetup & {
	id: string
	createdAt: Date
	/** Last change; see `BaseGame`. */
	updatedAt: Date
	/** When it was won, if it has been. */
	completedAt?: Date
	/** Cards dealt each round scored so far, so later seat changes never rewrite them. */
	dealt: number[]
	/** Bids made for the round being played, by player id, before its tricks are in. */
	bids?: Record<string, number>
	players: SkullKingPlayer[]
}

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 8

/** 56 suit cards plus 14 specials (pirates, Tigress, Skull King, mermaids, escapes). */
const BASE_DECK = 70
/** Two Loot, the Kraken and the White Whale. */
const EXPANSION_CARDS = 4

/** Bonus points, from the rulebook. */
export const BONUS_POINTS = {
	fourteens: 10,
	black14: 20,
	mermaids: 20,
	pirates: 30,
	skullKing: 40,
	loot: 20,
} as const

/** How many of each bonus card the deck holds, so a round can't claim more. */
export const BONUS_LIMITS = {
	fourteens: 3,
	mermaids: 2,
	/** Five pirates, and the Tigress when played as one. */
	pirates: 6,
	/** Two loot cards, each an alliance of two players. */
	loot: 4,
	/** Loot alliances one player can be part of in a round. */
	lootPerPlayer: 2,
} as const

export const DEALS: Record<DealId, { label: string; hint: string; cards: number[] }> = {
	classic: { label: 'Standard', hint: '10 rounds, 1 to 10 cards', cards: range(1, 10) },
	even: {
		label: 'Even Keeled',
		hint: 'Two rounds each of 2, 4, 6, 8, 10',
		cards: [2, 2, 4, 4, 6, 6, 8, 8, 10, 10],
	},
	brawl: { label: 'Skip to the Brawl', hint: 'One round each of 6 to 10', cards: range(6, 10) },
	skirmish: { label: 'Swift-n-Salty Skirmish', hint: 'Five rounds of 5', cards: [5, 5, 5, 5, 5] },
	barrage: { label: 'Broadside Barrage', hint: 'Ten rounds of 10', cards: Array(10).fill(10) },
	whirlpool: {
		label: 'Whirlpool',
		hint: 'Two rounds each of 9, 7, 5, 3, 1',
		cards: [9, 9, 7, 7, 5, 5, 3, 3, 1, 1],
	},
	bedtime: { label: 'Past Your Bedtime', hint: 'One round of 1 card', cards: [1] },
}

export const DEAL_IDS = Object.keys(DEALS) as DealId[]

export const SCORINGS: Record<ScoringId, { label: string; hint: string }> = {
	'skull-king': {
		label: 'Skull King',
		hint: 'Exact bid 20 a trick, zero bids 10 a card. Misses lose points.',
	},
	rascal: {
		label: 'Rascal',
		hint: 'Every round is worth 10 a card: all of it for an exact bid, half when off by one.',
	},
}

export const DEFAULT_SETUP: SkullKingSetup = {
	deal: 'classic',
	scoring: 'skull-king',
	cannonball: false,
	expansion: false,
}

function range(from: number, to: number) {
	return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

/** Bump this and add a `migrate` step whenever the persisted shape changes. */
const STORE_VERSION = 1

/**
 * Hands at the table: two players add Graybeard, the rulebook's ghost third
 * hand, who takes tricks (and bonus cards) of his own.
 */
export const handsAtTable = (players: number) => (players === 2 ? 3 : players)

/**
 * The most cards each hand can get: with 8 at the table the deck runs short
 * past 8 cards, so the last rounds repeat 8 (9 with the expansion cards).
 */
export const maxCardsFor = (players: number, expansion: boolean) =>
	Math.floor((BASE_DECK + (expansion ? EXPANSION_CARDS : 0)) / handsAtTable(Math.max(players, 1)))

/** How many rounds the game lasts. */
export const roundCount = (game: Pick<SkullKingGame, 'deal'>) => DEALS[game.deal].cards.length

/** Cards each player gets in round `round` (1-based): as dealt for rounds scored, else the plan. */
export const cardsForRound = (
	game: Pick<SkullKingGame, 'deal' | 'dealt' | 'expansion' | 'players'>,
	round: number,
) =>
	game.dealt[round - 1] ??
	Math.min(DEALS[game.deal].cards[round - 1], maxCardsFor(game.players.length, game.expansion))

/** Every round's card count, in order. */
export const dealOrder = (game: Pick<SkullKingGame, 'deal' | 'dealt' | 'expansion' | 'players'>) =>
	Array.from({ length: roundCount(game) }, (_, i) => cardsForRound(game, i + 1))

export const roundsPlayed = (game: Pick<SkullKingGame, 'dealt'>) => game.dealt.length

export const isGameOver = (game: SkullKingGame) =>
	game.players.length > 0 && roundsPlayed(game) >= roundCount(game)

/** The round being played now (1-based), or null once the game is over. */
export const currentRound = (game: SkullKingGame) =>
	isGameOver(game) ? null : roundsPlayed(game) + 1

/** The bonus a round's captures are worth in full. */
export const bonusPoints = (bonus: SkullKingBonus = {}) =>
	(bonus.fourteens ?? 0) * BONUS_POINTS.fourteens +
	(bonus.black14 ? BONUS_POINTS.black14 : 0) +
	(bonus.mermaids ?? 0) * BONUS_POINTS.mermaids +
	(bonus.pirates ?? 0) * BONUS_POINTS.pirates +
	(bonus.skullKing ? BONUS_POINTS.skullKing : 0) +
	(bonus.loot ?? 0) * BONUS_POINTS.loot

export const hasBonus = (bonus: SkullKingBonus = {}) => bonusPoints(bonus) > 0

/**
 * What one entry scores in a round dealing `cards` cards.
 *
 * Skull King's scoring: an exact bid of 1+ earns 20 a trick, an exact zero bid
 * 10 a card dealt. A miss loses 10 for every trick off (a failed zero bid, 10
 * a card). Bonuses only count on an exact bid.
 *
 * Rascal's scoring: the round is worth 10 a card whatever the bid. Exact gets
 * all of it, off by one half, further off nothing; bonuses the same. A
 * cannonball bet is 15 a card for an exact bid and nothing otherwise.
 */
export const entryScore = (
	entry: SkullKingEntry,
	cards: number,
	scoring: ScoringId,
	cannonballs = false,
) => {
	const off = Math.abs(entry.bid - entry.tricks)
	const bonus = bonusPoints(entry.bonus)
	if (scoring === 'rascal') {
		if (cannonballs && entry.cannonball) return off === 0 ? 15 * cards + bonus : 0
		if (off === 0) return 10 * cards + bonus
		if (off === 1) return (10 * cards + bonus) / 2
		return 0
	}
	if (entry.bid === 0) return off === 0 ? 10 * cards + bonus : -10 * cards
	return off === 0 ? 20 * entry.bid + bonus : -10 * off
}

/** Each player's score for every round played, lined up with `rounds`. */
export const roundScores = (game: SkullKingGame, player: SkullKingPlayer) =>
	player.rounds.map((entry, r) =>
		entryScore(entry, game.dealt[r] ?? 0, game.scoring, game.cannonball),
	)

export const playerTotal = (game: SkullKingGame, player: SkullKingPlayer) =>
	roundScores(game, player).reduce((sum, s) => sum + s, 0)

/** After the last round, everyone with the highest total wins; ties share the win. */
export const getWinners = (game: SkullKingGame): SkullKingPlayer[] => {
	if (!isGameOver(game)) return []
	const totals = game.players.map((p) => playerTotal(game, p))
	const best = Math.max(...totals)
	return game.players.filter((_, i) => totals[i] === best)
}

const store = createGameStore<SkullKingGame>({
	name: 'scoreboard-skull-king-games',
	version: STORE_VERSION,
	isFinished: (game) => getWinners(game).length > 0,
	roundsPlayed: (game) => Math.max(0, ...game.players.map((p) => p.rounds.length)),
})
const { getGame, updateGame } = store

export const useSkullKingStore = store.useStore
export const deleteGame = store.deleteGame

const checkSetup = (setup: SkullKingSetup) => {
	if (!DEAL_IDS.includes(setup.deal)) throw new Error('Pick how the rounds deal.')
	if (!(setup.scoring in SCORINGS)) throw new Error('Pick a way to score.')
}

const cleanSetup = (setup: SkullKingSetup): SkullKingSetup => ({
	deal: setup.deal,
	scoring: setup.scoring,
	// Cannonballs only exist in Rascal's scoring.
	cannonball: setup.scoring === 'rascal' && setup.cannonball,
	expansion: setup.expansion,
})

/**
 * Starts a game; given a table (for a rematch), seats those players in their
 * colors. `setup` picks the deal and scoring, the standard game by default.
 */
export const addGame = (table: readonly Seat[] = [], setup: SkullKingSetup = DEFAULT_SETUP) => {
	checkSetup(setup)
	return store.addGame({
		...cleanSetup(setup),
		dealt: [],
		players: seatTable(table).map((p) => ({ ...p, rounds: [] })),
	})
}

/** The setup a game was played with, to copy into the next one. */
export const setupOf = (game: SkullKingSetup): SkullKingSetup => cleanSetup(game)

/** Starts a new game with this game's players and setup, and returns its id. */
export const playAgain = (id: string) => {
	const game = getGame(id)
	return game && addGame(playAgainTable(game.players), setupOf(game))
}

/** Changes the deal and scoring. Only before the first round, since scores depend on them. */
export const setSetup = (setup: SkullKingSetup, id: string) => {
	const game = getGame(id)
	if (!game) return
	checkSetup(setup)
	if (roundsPlayed(game) > 0) {
		throw new Error('The rules are set once the first round is scored.')
	}
	updateGame(id, (g) => ({ ...g, ...cleanSetup(setup) }))
}

export const addPlayer = (seat: string | Seat, id: string) => {
	const game = getGame(id)
	if (!game) return

	// Each round's deal depends on who's at the table, and nobody skips rounds.
	if (roundsPlayed(game) > 0) {
		throw new Error('Players can only join before the first round is scored.')
	}
	if (game.players.length >= MAX_PLAYERS) {
		throw new Error(`Skull King seats at most ${MAX_PLAYERS} players.`)
	}

	const player: SkullKingPlayer = { ...newPlayer(seat, game.players), rounds: [] }
	updateGame(id, (g) => ({ ...g, bids: undefined, players: [...g.players, player] }))
}

export const deletePlayer = (playerId: string, id: string) => {
	const game = getGame(id)
	if (!game) return
	if (isGameOver(game)) throw new Error("The game is over, so players can't be removed")
	if (roundsPlayed(game) > 0 && game.players.length <= MIN_PLAYERS) {
		throw new Error(`Skull King needs at least ${MIN_PLAYERS} players.`)
	}

	updateGame(id, (g) => {
		const players = g.players.filter((p) => p.id !== playerId)
		const bids = g.bids && { ...g.bids }
		if (bids) delete bids[playerId]
		// With nobody left, the rounds played go with them.
		return { ...g, dealt: players.length === 0 ? [] : g.dealt, bids, players }
	})
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const checkCount = (n: number | undefined, max: number, what: string, name: string) => {
	if (n === undefined) return
	if (!Number.isInteger(n) || n < 0) throw new Error(`${name}'s ${what} must be a whole number.`)
	if (n > max) throw new Error(`${name} can't have more than ${max} ${what}.`)
}

/** Throws a message to show if this player's bid alone couldn't be right for `cards` cards. */
const checkBid = (bid: number, cards: number, name: string) => {
	if (!Number.isInteger(bid) || bid < 0) throw new Error(`Enter ${name}'s bid.`)
	if (bid > cards) {
		throw new Error(`${name} can't bid ${bid} with ${plural(cards, 'card')} in hand.`)
	}
}

/**
 * Throws a message to show the user if a round dealing `cards` cards couldn't
 * have gone this way: bids and tricks from 0 to the cards dealt, every trick
 * won by someone (only the Kraken and White Whale can sink one, and Graybeard
 * takes some when two play), and no more bonus cards than the deck holds or
 * a player's tricks could carry.
 */
export const validateRound = (
	entries: SkullKingEntry[],
	cards: number,
	game: Pick<SkullKingGame, 'players' | 'expansion' | 'scoring' | 'cannonball'>,
) => {
	if (entries.length !== game.players.length) throw new Error('Score every player.')
	const hands = handsAtTable(game.players.length)
	const total = { fourteens: 0, black14: 0, mermaids: 0, pirates: 0, skullKing: 0, loot: 0 }

	entries.forEach((entry, i) => {
		const name = game.players[i].name
		checkBid(entry.bid, cards, name)
		if (!Number.isInteger(entry.tricks) || entry.tricks < 0) {
			throw new Error(`Enter how many tricks ${name} took.`)
		}
		if (entry.tricks > cards) {
			throw new Error(
				`${name} can't take ${entry.tricks} tricks when only ${cards} were played.`,
			)
		}
		if (entry.cannonball && !(game.scoring === 'rascal' && game.cannonball)) {
			throw new Error('Cannonballs are only for Rascal’s scoring with cannonballs on.')
		}

		const b = entry.bonus ?? {}
		checkCount(b.fourteens, BONUS_LIMITS.fourteens, 'colored 14s', name)
		checkCount(b.mermaids, BONUS_LIMITS.mermaids, 'mermaids captured', name)
		checkCount(b.pirates, BONUS_LIMITS.pirates, 'pirates captured', name)
		checkCount(b.loot, BONUS_LIMITS.lootPerPlayer, 'loot alliances', name)
		if (b.loot && !game.expansion) {
			throw new Error('Loot is an expansion card. Turn the expansion cards on in the rules.')
		}

		// Cards in the tricks they won: each holds one card from every hand.
		const captured =
			(b.fourteens ?? 0) +
			(b.black14 ? 1 : 0) +
			(b.mermaids ? b.mermaids + 1 : 0) +
			(b.pirates ? b.pirates + 1 : 0) +
			(b.skullKing ? 2 : 0)
		if (captured > 0 && entry.tricks === 0) {
			throw new Error(`${name} took no tricks, so they captured no bonus cards.`)
		}
		if (captured > entry.tricks * hands) {
			throw new Error(
				`${name}'s ${plural(entry.tricks, 'trick')} held only ${entry.tricks * hands} cards, too few for those bonuses.`,
			)
		}
		// The Skull King is played once, so its pirates all fell in that one trick.
		if ((b.pirates ?? 0) > hands - 1) {
			throw new Error(
				`${name}'s Skull King took one trick of ${hands} cards, so at most ${hands - 1} pirates.`,
			)
		}
		if (b.pirates && b.skullKing) {
			throw new Error(
				`${name} can't capture pirates with the Skull King and also capture the Skull King.`,
			)
		}

		total.fourteens += b.fourteens ?? 0
		total.black14 += b.black14 ? 1 : 0
		total.mermaids += b.mermaids ?? 0
		total.pirates += b.pirates ?? 0
		total.skullKing += b.skullKing ? 1 : 0
		total.loot += b.loot ?? 0
	})

	const tricks = entries.reduce((sum, e) => sum + e.tricks, 0)
	// Graybeard (two players) takes tricks too, and the Kraken and White Whale can each sink one.
	const sinkable = game.expansion ? 2 : 0
	const fewest = hands > game.players.length ? 0 : Math.max(0, cards - sinkable)
	if (tricks > cards) {
		throw new Error(
			`That's ${tricks} tricks, but only ${plural(cards, 'trick was', 'tricks were')} played.`,
		)
	}
	if (tricks < fewest) {
		throw new Error(
			game.expansion
				? `That's only ${tricks} of ${cards} tricks. The Kraken and White Whale sink at most one each.`
				: `That's only ${tricks} of ${cards} tricks. Every trick goes to someone.`,
		)
	}

	if (total.fourteens > BONUS_LIMITS.fourteens) {
		throw new Error(`The deck has only ${BONUS_LIMITS.fourteens} colored 14s.`)
	}
	if (total.black14 > 1) throw new Error('Only one player can capture the black 14.')
	if (total.skullKing > 1) throw new Error('Only one player can capture the Skull King.')
	if (entries.filter((e) => e.bonus?.pirates).length > 1) {
		throw new Error('Only the player with the Skull King can capture pirates with it.')
	}
	if (total.pirates > 0 && total.skullKing > 0) {
		throw new Error(
			'The Skull King either captured pirates or got captured by a mermaid, not both.',
		)
	}
	// A mermaid that captured the Skull King wasn't also captured by a pirate.
	const freeMermaids = BONUS_LIMITS.mermaids - total.skullKing
	if (total.mermaids > freeMermaids) {
		throw new Error(
			total.skullKing
				? 'One mermaid captured the Skull King, so only one can be captured by a pirate.'
				: `The deck has only ${BONUS_LIMITS.mermaids} mermaids.`,
		)
	}
	if (total.pirates > BONUS_LIMITS.pirates) {
		throw new Error('The deck has only 5 pirates and the Tigress.')
	}
	if (total.loot > BONUS_LIMITS.loot) {
		throw new Error('Two loot cards make at most two alliances of two players each.')
	}
}

const cleanEntry = (entry: SkullKingEntry): SkullKingEntry => {
	const b = entry.bonus ?? {}
	const bonus: SkullKingBonus = {
		...(b.fourteens ? { fourteens: b.fourteens } : {}),
		...(b.black14 ? { black14: true } : {}),
		...(b.mermaids ? { mermaids: b.mermaids } : {}),
		...(b.pirates ? { pirates: b.pirates } : {}),
		...(b.skullKing ? { skullKing: true } : {}),
		...(b.loot ? { loot: b.loot } : {}),
	}
	return {
		bid: entry.bid,
		tricks: entry.tricks,
		...(Object.keys(bonus).length > 0 ? { bonus } : {}),
		...(entry.cannonball ? { cannonball: true } : {}),
	}
}

/** Saves the bids for the round being played, before its tricks are in; `bids` lines up with the players. */
export const setBids = (bids: number[], id: string) => {
	const game = getGame(id)
	if (!game) return
	const round = currentRound(game)
	if (round === null) throw new Error('This game is already over')
	if (bids.length !== game.players.length) throw new Error('Enter a bid for every player.')
	const cards = cardsForRound(game, round)
	bids.forEach((bid, i) => checkBid(bid, cards, game.players[i].name))

	updateGame(id, (g) => ({
		...g,
		bids: Object.fromEntries(g.players.map((p, i) => [p.id, bids[i]])),
	}))
}

/** Forgets the bids saved for the round being played. */
export const clearBids = (id: string) => updateGame(id, (g) => ({ ...g, bids: undefined }))

/** The bids saved for the round being played, lined up with the players, or null if there are none. */
export const pendingBids = (game: SkullKingGame): (number | undefined)[] | null =>
	game.bids ? game.players.map((p) => game.bids?.[p.id]) : null

/** Scores the next round; `entries` lines up with the players. */
export const addRound = (entries: SkullKingEntry[], id: string) => {
	const game = getGame(id)
	if (!game) return
	const round = currentRound(game)
	if (round === null) throw new Error('This game is already over')
	if (game.players.length < MIN_PLAYERS) {
		throw new Error(`Skull King needs at least ${MIN_PLAYERS} players.`)
	}
	const cards = cardsForRound(game, round)
	validateRound(entries, cards, game)

	updateGame(id, (g) => ({
		...g,
		dealt: [...g.dealt, cards],
		bids: undefined,
		players: g.players.map((p, i) => ({ ...p, rounds: [...p.rounds, cleanEntry(entries[i])] })),
	}))
}

/** Replaces round `round` (1-based); `entries` lines up with the players. */
export const editRound = (round: number, entries: SkullKingEntry[], id: string) => {
	const game = getGame(id)
	if (!game) return
	if (round < 1 || round > roundsPlayed(game)) throw new Error("That round doesn't exist")
	validateRound(entries, game.dealt[round - 1], game)

	updateGame(id, (g) => ({
		...g,
		players: g.players.map((p, i) => ({
			...p,
			rounds: p.rounds.map((e, r) => (r === round - 1 ? cleanEntry(entries[i]) : e)),
		})),
	}))
}

/** Removes the last round scored. Only the last one can go, since each round's deal follows from its place. */
export const deleteLastRound = (id: string) => {
	const game = getGame(id)
	if (!game) return
	if (roundsPlayed(game) === 0) throw new Error('No rounds have been scored yet')

	updateGame(id, (g) => ({
		...g,
		dealt: g.dealt.slice(0, -1),
		bids: undefined,
		players: g.players.map((p) => ({ ...p, rounds: p.rounds.slice(0, -1) })),
	}))
}

/** "Standard deal", "Whirlpool · Rascal's scoring"... for chips and the rules button. */
export const setupLabel = (setup: SkullKingSetup) =>
	[
		DEALS[setup.deal].label,
		setup.scoring === 'rascal' ? `Rascal${setup.cannonball ? ' + cannonballs' : ''}` : null,
		setup.expansion ? 'Expansion' : null,
	]
		.filter(Boolean)
		.join(' · ')

/** The landing page's view of a game: totals, who won and how far along it is. */
export const summarizeGame = (game: SkullKingGame): GameSummary => {
	const rounds = roundCount(game)
	const next = currentRound(game)
	const played = roundsPlayed(game)
	return {
		id: game.id,
		...gameTimes(game),
		players: game.players.map((p) => ({
			id: p.id,
			name: p.name,
			colorIndex: p.colorIndex,
			...profileField(p.profileId),
			score: playerTotal(game, p),
		})),
		winnerIds: getWinners(game).map((p) => p.id),
		progress:
			played === 0
				? `${plural(rounds, 'round')} · Not started`
				: next === null
					? `${plural(rounds, 'round')} played`
					: `Round ${next} of ${rounds} · ${plural(cardsForRound(game, next), 'card')}`,
	}
}

export type SkullKingRecords = {
	/** The highest winning total in a standard 10-round game, and who (the first to get it). */
	bestGame: { name: string; colorIndex: number; score: number } | null
	/** Bids made exactly, and bids made in all, across every saved game. */
	bidsMade: number
	bidsTotal: number
	/** Times the Skull King was captured by a mermaid. */
	skullKingsSunk: number
}

/** Skull King's own Hall of fame records, over every saved game. */
export const getRecords = (games: Iterable<SkullKingGame>): SkullKingRecords => {
	let bestGame: SkullKingRecords['bestGame'] = null
	let bidsMade = 0
	let bidsTotal = 0
	let skullKingsSunk = 0
	for (const game of oldestFirst(games)) {
		for (const player of game.players) {
			for (const entry of player.rounds) {
				bidsTotal++
				if (entry.bid === entry.tricks) bidsMade++
				if (entry.bonus?.skullKing) skullKingsSunk++
			}
		}
		// Shorter games and Rascal's scoring would make for odd records, so only standard games count.
		if (game.deal !== 'classic' || game.scoring !== 'skull-king') continue
		for (const winner of getWinners(game)) {
			const score = playerTotal(game, winner)
			if (!bestGame || score > bestGame.score) {
				bestGame = { name: winner.name, colorIndex: winner.colorIndex, score }
			}
		}
	}
	return { bestGame, bidsMade, bidsTotal, skullKingsSunk }
}
