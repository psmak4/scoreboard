/**
 * Page titles and descriptions, shared by the app (which sets the tab title as
 * you move around) and the build (which writes them into each route's static
 * HTML for search engines and link previews).
 */

export const SITE_NAME = 'Scoreboard'

/**
 * The app's public address. The build uses Netlify's primary domain when it
 * has one and falls back to this; shared results always point here.
 */
export const SITE_URL = 'https://thescoreboard.games'

/**
 * Usage counts go to this path on our own site, and Netlify passes them on to
 * PostHog (a rule in `_redirects`, written by seo-plugin.ts), so ad blockers
 * that block PostHog's address don't hide them. A plain name on purpose:
 * blockers also look for words like "analytics". No game can use this path.
 */
export const ANALYTICS_PATH = '/tally'

/**
 * Link previews (iMessage, Slack, Facebook and friends) cut descriptions off
 * around 125 characters, so every page's description stays within this.
 */
export const MAX_DESCRIPTION_LENGTH = 125

export const HOME_TITLE = 'Scoreboard: a free score keeper for card and dice games'

export const HOME_DESCRIPTION =
	'Keep score for Nertz, Phase 10, Yahtzee, Cribbage, Spades, Uno and more. Crown a winner, skip the pencil. Free and offline.'

export const ABOUT_TITLE = `About | ${SITE_NAME}`

export const PLAYERS_TITLE = `Players and groups | ${SITE_NAME}`

export const ABOUT_DESCRIPTION =
	'Why Scoreboard exists: free, no account, works offline, saved on your device. Every game it scores and how to install it.'

export const PRIVACY_TITLE = `Privacy & terms | ${SITE_NAME}`

export const PRIVACY_DESCRIPTION =
	'No account, no cookies, no ads, and your scores stay on your device. What we count anonymously, in plain English.'

export const CONTACT_TITLE = `Contact | ${SITE_NAME}`

export const CONTACT_DESCRIPTION =
	'Suggest a game for Scoreboard to keep score for, report a bug or ask a question. No account needed.'

export const HOW_TO_PLAY_TITLE = `How to play: rules for card, dice and tile games | ${SITE_NAME}`

export const HOW_TO_PLAY_DESCRIPTION =
	'Plain-English rules for Nertz, Phase 10, Cribbage, Spades, Canasta and more: setup, turns, scoring and how to win.'

export const SCORE_SHEETS_TITLE = `Free printable score sheets for card and dice games | ${SITE_NAME}`

export const SCORE_SHEETS_DESCRIPTION =
	'Free printable score sheets for Yahtzee, Phase 10, Spades, Cribbage, Hearts and more, with the scoring rules on every page.'

type GameLike = {
	name: string
	blurb: string
	about?: { description: string; title?: string }
	scoreSheetTitle?: string
}

export const gameTitle = (game: Pick<GameLike, 'name' | 'about'>) =>
	`${game.about?.title ?? `${game.name} Score Keeper`} | ${SITE_NAME}`

export const gameDescription = (game: GameLike) =>
	game.about?.description ??
	`Free ${game.name} score keeper. ${game.blurb} Works offline, nothing to sign up for.`

/** A game's how-to-play page, like "How to play Nertz: rules & scoring | Scoreboard". */
export const howToPlayTitle = (game: Pick<GameLike, 'name'>) =>
	`How to play ${game.name}: rules & scoring | ${SITE_NAME}`

/** A game's printable score sheet, like "Printable Nertz score sheet (free PDF) | Scoreboard". */
export const scoreSheetTitle = (game: Pick<GameLike, 'name' | 'scoreSheetTitle'>) =>
	`${game.scoreSheetTitle ?? `Printable ${game.name} score sheet (free PDF)`} | ${SITE_NAME}`

/** The tab title for a path, like "Nertz Score Keeper | Scoreboard" on /nertz/abc. */
export const titleForPath = (pathname: string, games: readonly (GameLike & { path: string })[]) => {
	if (pathname === '/') return HOME_TITLE
	if (pathname === '/about') return ABOUT_TITLE
	if (pathname === '/players') return PLAYERS_TITLE
	if (pathname === '/privacy') return PRIVACY_TITLE
	if (pathname === '/contact') return CONTACT_TITLE
	if (pathname === '/how-to-play') return HOW_TO_PLAY_TITLE
	if (pathname === '/score-sheets') return SCORE_SHEETS_TITLE
	const game = games.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`))
	if (game && pathname === `${game.path}/games`) return `${game.name} games | ${SITE_NAME}`
	if (game && pathname === `${game.path}/how-to-play`) return howToPlayTitle(game)
	if (game && pathname === `${game.path}/score-sheet`) return scoreSheetTitle(game)
	return game ? gameTitle(game) : SITE_NAME
}
