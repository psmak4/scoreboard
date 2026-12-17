import { summaryStandings, type GameSummary, type SummaryPlayer } from '@/lib/game-summary'
import { SITE_URL } from '@/lib/seo'

/** Where shared results point people: the app's public address. */
export const SHARE_SITE_URL = SITE_URL

/** The address without its scheme, as printed on the results image. */
export const SHARE_SITE_LABEL = SHARE_SITE_URL.replace(/^https?:\/\//, '')

/** A game's landing page on the public site, like "https://thescoreboard.games/nertz". */
export const shareUrl = (path: string) => `${SHARE_SITE_URL}${path}`

/** The game a result is from: just what sharing needs. */
export type ShareGame = { name: string; path: string; lowWins?: boolean }

export type ShareResult = {
	game: ShareGame
	/** Best first. */
	standings: SummaryPlayer[]
	winners: SummaryPlayer[]
}

/** A finished game's standings and winners, or null while nobody has won. */
export const shareResult = (game: ShareGame, summary: GameSummary): ShareResult | null => {
	if (summary.winnerIds.length === 0) return null
	const standings = summaryStandings(summary, { lowWins: game.lowWins })
	const winners = standings.filter((p) => summary.winnerIds.includes(p.id))
	if (winners.length === 0) return null
	// A named Wild Card game shares as itself: "Ann won Wingspan 92 to 85".
	return {
		game: {
			...game,
			name: summary.title ?? game.name,
			lowWins: summary.lowWins ?? game.lowWins,
		},
		standings,
		winners,
	}
}

/** Scores as printed: a real minus sign for negatives. */
export const formatScore = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n))

/** "Ann", "Ann and Bob", "Ann, Bob and Cy". */
const names = (players: SummaryPlayer[]) => {
	const list = players.map((p) => p.name)
	return list.length <= 1 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
}

/** The one-line brag, like "Preston won Nertz 112 to 98 🏆". */
export const resultHeadline = ({ game, standings, winners }: ShareResult) => {
	const [winner] = winners
	if (winners.length > 1) {
		return `${names(winners)} tied for the win in ${game.name} at ${formatScore(winner.score)} 🏆`
	}
	const runnerUp = standings.find((p) => p.id !== winner.id)
	if (!runnerUp) return `${winner.name} scored ${formatScore(winner.score)} in ${game.name} 🏆`
	return `${winner.name} won ${game.name} ${formatScore(winner.score)} to ${formatScore(runnerUp.score)} 🏆`
}

/** Everything a share carries as text. */
export const shareText = (result: ShareResult) => ({
	title: `${result.game.name} results`,
	text: `${resultHeadline(result)}\nKept score with Scoreboard`,
	url: shareUrl(result.game.path),
})

/** For the clipboard and for apps that only take one block of text. */
export const shareTextWithLink = (result: ShareResult) => {
	const { text, url } = shareText(result)
	return `${text} ${url}`
}

/** The image's file name, like "nertz-results.png". */
export const shareFileName = (game: ShareGame) =>
	`${
		game.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'game'
	}-results.png`
