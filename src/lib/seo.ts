/**
 * Page titles and descriptions, shared by the app (which sets the tab title as
 * you move around) and the build (which writes them into each route's static
 * HTML for search engines and link previews).
 */

export const SITE_NAME = 'Scoreboard'

export const HOME_TITLE = 'Scoreboard: a free score keeper for card and dice games'

export const HOME_DESCRIPTION =
	'Keep score for Nertz, Phase 10, Golf, Yahtzee, Cribbage, Spades, Uno and more. Crown a winner, skip the pencil. Free, works offline, saved on your device.'

export const ABOUT_TITLE = `About | ${SITE_NAME}`

export const PLAYERS_TITLE = `Players and groups | ${SITE_NAME}`

export const ABOUT_DESCRIPTION =
	'Scoreboard keeps score for card games at the table. Everything stays on your device, so there’s nothing to sign up for.'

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
	const game = games.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`))
	if (game && pathname === `${game.path}/games`) return `${game.name} games | ${SITE_NAME}`
	return game ? gameTitle(game) : SITE_NAME
}
