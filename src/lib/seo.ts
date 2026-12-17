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

export const HOME_TITLE = 'Scoreboard: a free score keeper for card and dice games'

export const HOME_DESCRIPTION =
	'Keep score for Nertz, Phase 10, Golf, Yahtzee, Cribbage, Spades, Uno and more. Crown a winner, skip the pencil. Free, works offline, saved on your device.'

export const ABOUT_TITLE = `About | ${SITE_NAME}`

export const PLAYERS_TITLE = `Players and groups | ${SITE_NAME}`

export const ABOUT_DESCRIPTION =
	'Why Scoreboard exists, what makes it different (free, no account, works offline, saved on your device), every game it keeps score for, and how to install it.'

export const PRIVACY_TITLE = `Privacy & terms | ${SITE_NAME}`

export const PRIVACY_DESCRIPTION =
	'No account, no cookies, no ads, and your scores stay on your device. What Scoreboard counts anonymously, plus the plain-English privacy policy and terms of use.'

export const CONTACT_TITLE = `Contact | ${SITE_NAME}`

export const CONTACT_DESCRIPTION =
	'Suggest a game for Scoreboard to keep score for, report a bug or ask a question. No account needed.'

type GameLike = { name: string; blurb: string; about?: { description: string } }

export const gameTitle = (game: Pick<GameLike, 'name'>) =>
	`${game.name} Score Keeper | ${SITE_NAME}`

export const gameDescription = (game: GameLike) =>
	game.about?.description ??
	`Free ${game.name} score keeper. ${game.blurb} Works offline, nothing to sign up for.`

/** The tab title for a path, like "Nertz Score Keeper | Scoreboard" on /nertz/abc. */
export const titleForPath = (pathname: string, games: readonly (GameLike & { path: string })[]) => {
	if (pathname === '/') return HOME_TITLE
	if (pathname === '/about') return ABOUT_TITLE
	if (pathname === '/players') return PLAYERS_TITLE
	if (pathname === '/privacy') return PRIVACY_TITLE
	if (pathname === '/contact') return CONTACT_TITLE
	const game = games.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`))
	if (game && pathname === `${game.path}/games`) return `${game.name} games | ${SITE_NAME}`
	return game ? gameTitle(game) : SITE_NAME
}
