import type { GameAbout } from '@/lib/games'
import { SkyjoHeroArt } from '@/components/skyjo/hero-art'

/** Skyjo's landing page: hero, rules card, search description and empty state. */
export const SKYJO_ABOUT: GameAbout = {
	tagline: 'Flip, swap and clear columns until your grid is as low as it goes.',
	facts: ['2–8 players', 'Skyjo deck', 'Low score wins'],
	HeroArt: SkyjoHeroArt,
	scoring: [
		'When a round ends, everyone adds up the cards left in their grid of 12.',
		'Cards count their number, from −2 to 12. Three alike in a column are cleared and score 0.',
		'Whoever ended the round doubles their score unless it’s the lowest on its own (only above 0).',
		'So a grid scores −16 to 140. The app won’t take a score no grid can make.',
	],
	houseRules: [
		'Once anyone reaches 100, the lowest total wins. Change the target in any game.',
		'Tied for the lowest at the end? You share the win.',
		'Pick who ended each round and the app works out the doubling. Turn doubling off if your table skips it.',
		'Type each score or tap the cards. Everyone joins before the first round.',
		'Tap any round to fix a score or delete it.',
	],
	description:
		'Free Skyjo score keeper. Score every round, double the round ender automatically, play to 100, low wins. Works offline.',
	empty: {
		title: 'Clear skies so far',
		hint: 'Deal twelve cards each into a grid of three by four, flip two, and start the first game.',
	},
}
