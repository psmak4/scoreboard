import { QwixxHeroArt } from '@/components/qwixx/hero-art'
import type { GameAbout } from '@/lib/games'

/** Qwixx's landing page: hero, quick rules and search description. */
export const QWIXX_ABOUT: GameAbout = {
	tagline: 'Roll six dice, cross off left to right, and lock a row before anyone else.',
	facts: ['2–5 players', 'Six dice + sheets', 'Highest score wins'],
	HeroArt: QwixxHeroArt,
	scoring: [
		'Count the crosses in each colored row. The more in one row, the more it’s worth.',
		'1 cross is 1 point, 2 are 3, 3 are 6, and so on up to 78 for 12.',
		'Locking a row counts as one more cross.',
		'Each penalty costs 5 points.',
	],
	houseRules: [
		'Enter how many numbers each player crossed in each row and whether they locked it. We do the math.',
		'A row locks only after 5 crosses, and its last number always locks it, so impossible sheets get caught.',
		'Two locked rows or a fourth penalty ends the game. Change the penalty value or either ending in any game.',
		'Highest total wins, and ties share it. Tap any sheet to fix it.',
	],
	description:
		'Free Qwixx score keeper. Count each row’s crosses and locks, take off penalties, crown the winner. Works offline.',
	empty: {
		title: 'Not a single cross yet',
		hint: 'Grab the six dice and a sheet each, then start the first game. Left to right, no going back.',
	},
}
