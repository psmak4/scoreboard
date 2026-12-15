import { RummikubHeroArt } from '@/components/rummikub/hero-art'
import type { GameAbout } from '@/lib/games'

/** Rummikub's landing page: hero banner, rules card, empty state and search description. */
export const RUMMIKUB_ABOUT: GameAbout = {
	tagline: 'Runs, groups and a race to an empty rack. Leftover tiles cost you.',
	facts: ['2–4 players', '106 tiles', '4 rounds'],
	HeroArt: RummikubHeroArt,
	scoring: [
		'Whoever goes out scores the total of every other rack.',
		'Everyone else loses what’s left on their own rack.',
		'Numbers count face value; a joker left on your rack costs 30.',
		'Pool ran dry? The lowest rack wins the difference from each other rack.',
	],
	houseRules: [
		'Four rounds by default, then the highest total wins. Change the count in any game.',
		'A tie after the last round is a shared win.',
		'Everyone joins before round 1, so nobody starts behind.',
		'Tap any round to fix a rack or delete it.',
	],
	description:
		'Free Rummikub score keeper. Add up the racks, the winner collects, and the totals tally themselves. Works offline, nothing to sign up for.',
	empty: {
		title: 'No tiles on the table',
		hint: 'Shuffle the tiles face down, draw fourteen each, and start the first game.',
	},
}
