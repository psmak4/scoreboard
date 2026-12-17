/**
 * "Tap the cards" hand counting: instead of adding up a hand in your head, tap
 * each card left in it and the app totals it. Each game describes its deck as
 * a list of card kinds, with what each is worth and how many the deck holds,
 * so a hand can never use more copies of a card than exist.
 */

export type CardKind = {
	/** Stable key, e.g. "K" or "joker". */
	id: string
	/** What's printed on the card button: "K", "Joker", "Wild". */
	label: string
	/** Spoken name, singular: "King", "Joker". Defaults to `label`. */
	name?: string
	/** Spoken plural: "Kings". Defaults to `name` + "s". */
	plural?: string
	points: number
	/** How many the whole deck holds. */
	copies: number
	/** Show the card picked out, e.g. this round's wild rank. */
	highlight?: boolean
	/** A short tag under the points, e.g. "wild". */
	tag?: string
}

export type CardDeck = {
	kinds: readonly CardKind[]
	/** Most cards one hand can hold when the round ends, if there's a limit. */
	maxCards?: number
}

/** How many of each kind, by kind id. Missing ids mean none. */
export type CardCounts = Record<string, number>

export const nameOf = (kind: CardKind) => kind.name ?? kind.label
export const pluralOf = (kind: CardKind) => kind.plural ?? `${nameOf(kind)}s`

export const cardTotal = (deck: CardDeck, counts: CardCounts) =>
	deck.kinds.reduce((sum, kind) => sum + (counts[kind.id] ?? 0) * kind.points, 0)

export const cardCount = (counts: CardCounts) =>
	Object.values(counts).reduce((sum, n) => sum + n, 0)

/** Adds up several hands' counts, e.g. every hand being tapped in one dialog. */
export const poolCounts = (hands: readonly (CardCounts | null | undefined)[]): CardCounts => {
	const pool: CardCounts = {}
	for (const hand of hands) {
		if (!hand) continue
		for (const [id, n] of Object.entries(hand)) pool[id] = (pool[id] ?? 0) + n
	}
	return pool
}

/**
 * Why one more `kind` can't go into `hand`, or null if it can. `pool` is every
 * hand being counted together, this one included, since the deck is shared.
 */
export const addProblem = (
	deck: CardDeck,
	hand: CardCounts,
	pool: CardCounts,
	kind: CardKind,
): string | null => {
	if (deck.maxCards !== undefined && cardCount(hand) >= deck.maxCards) {
		return `A hand holds at most ${deck.maxCards} ${deck.maxCards === 1 ? 'card' : 'cards'} here.`
	}
	if ((pool[kind.id] ?? 0) >= kind.copies) {
		const what = kind.copies === 1 ? nameOf(kind) : pluralOf(kind)
		return `The deck only has ${kind.copies} ${what}${cardCount(pool) > cardCount(hand) ? ' between all the hands' : ''}.`
	}
	return null
}

/** Adds one `kind`, or returns why it can't. */
export const addCard = (
	deck: CardDeck,
	hand: CardCounts,
	pool: CardCounts,
	kind: CardKind,
): CardCounts | string =>
	addProblem(deck, hand, pool, kind) ?? { ...hand, [kind.id]: (hand[kind.id] ?? 0) + 1 }

/** Takes one `kind` out, dropping it from the counts when none are left. */
export const removeCard = (hand: CardCounts, kindId: string): CardCounts => {
	const { [kindId]: n = 0, ...rest } = hand
	return n > 1 ? { ...rest, [kindId]: n - 1 } : rest
}

/**
 * The first way these hands together break the deck, or null if they fit.
 * The picker never builds such hands, but this backs it up in tests and if a
 * deck changes (a new round's wild rank) under counts already tapped.
 */
export const deckProblem = (deck: CardDeck, hands: readonly CardCounts[]): string | null => {
	for (const hand of hands) {
		if (deck.maxCards !== undefined && cardCount(hand) > deck.maxCards) {
			return `A hand holds at most ${deck.maxCards} cards here.`
		}
	}
	const pool = poolCounts(hands)
	for (const kind of deck.kinds) {
		if ((pool[kind.id] ?? 0) > kind.copies) {
			return `The deck only has ${kind.copies} ${kind.copies === 1 ? nameOf(kind) : pluralOf(kind)}.`
		}
	}
	return null
}

/** The highest total one hand could reach: its card limit filled with the priciest cards. */
export const worstHand = (deck: CardDeck) => {
	let left = deck.maxCards ?? Infinity
	let total = 0
	for (const kind of [...deck.kinds].sort((a, b) => b.points - a.points)) {
		const n = Math.min(left, kind.copies)
		total += n * kind.points
		left -= n
		if (left === 0) break
	}
	return total
}
