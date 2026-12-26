import { UnoHeroArt } from '@/components/uno/hero-art'
import type { GameAbout } from '@/lib/games'

/** Uno's landing page: hero banner, rules card, empty state and search description. */
export const UNO_ABOUT: GameAbout = {
	title: 'Uno Score Keeper: Free Scoring App',
	tagline: 'Match a color, slam a Wild, and don’t forget to call it on your last card.',
	facts: ['2–10 players', 'One deck', 'Race to 500'],
	HeroArt: UnoHeroArt,
	scoring: [
		'Whoever goes out first wins the hand.',
		'They score every card left in the other hands.',
		'Number cards count face value. Skip, Reverse and Draw Two are 20.',
		'Wilds and Wild Draw Fours are 50.',
	],
	houseRules: [
		'Once anyone reaches 500, the highest total wins. Change the target in any game.',
		'Tied for the lead? Deal another hand to break it.',
		'Late arrivals can join mid-game. They start at 0.',
		'Tap any hand to fix a score or delete it.',
	],
	description:
		'Free Uno scoring app. Enter each hand, keep running totals to 500 and see who’s winning. Works offline, no sign-up.',
	empty: {
		title: 'No cards on the table',
		hint: 'Shuffle up, deal seven each, flip the top card and start the first game.',
	},
}
