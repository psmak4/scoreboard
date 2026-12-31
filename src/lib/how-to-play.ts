/**
 * A game's full how-to-play guide at /<game>/how-to-play: the real rules of
 * the game, start to finish, in plain English. The landing page's rules card
 * only covers scoring and the house rules this app plays by; this is for the
 * table that's never played before, or the argument about what a joker can do.
 *
 * Each game's guide lives in `src/components/<game>/how-to-play.ts` and loads
 * only when its page opens (see `howToPlay` in the game registry).
 */

/** A two-column table, like card values: "Jokers" | "50". */
export type RulesTable = {
	/** The two column headings, like ["Card", "Points"]. */
	columns: [string, string]
	rows: [string, string][]
}

/**
 * One part of the guide, shown as its own card. Its pieces appear in this
 * order: paragraphs, numbered steps, bullets, the table, then notes.
 */
export type RulesSection = {
	/** Its anchor, so "On this page" and shared links can jump to it, like "scoring". */
	id: string
	title: string
	paragraphs?: string[]
	/** Things that happen in order, like dealing or a turn. Numbered. */
	steps?: string[]
	bullets?: string[]
	table?: RulesTable
	/** Paragraphs after everything else, like the fine print under a table. */
	notes?: string[]
}

/** A question tables ask, answered. */
export type Question = { question: string; answer: string }

/** Where a guide's rules were checked: a publisher's rulebook, or a site like Pagat. */
export type RulesSource = { label: string; url: string }

export type HowToPlay = {
	/** For search results and link previews. At most `MAX_DESCRIPTION_LENGTH` characters. */
	description: string
	/** The opening paragraph: what the game is and how you win it. */
	intro: string
	/** The guide itself, top to bottom. Most start with setup and end with variations. */
	sections: RulesSection[]
	/** Questions tables argue about, answered. */
	faq: Question[]
	/** The rules this guide was checked against. Only list one you've read and that backs it up. */
	sources: RulesSource[]
}

/** The page's address for a game at `path`, like "/nertz/how-to-play". */
export const howToPlayPath = (path: string) => `${path}/how-to-play`

/** The page that lists every game's guide. */
export const HOW_TO_PLAY_INDEX_PATH = '/how-to-play'
