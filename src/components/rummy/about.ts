import { RummyHeroArt } from '@/components/rummy/hero-art'
import type { GameAbout } from '@/lib/games'

/** Rummy's landing page: hero banner, scoring card and its search description. */
export const RUMMY_ABOUT: GameAbout = {
	tagline: 'Lay down your sets and runs, go out first, and bank everyone else’s cards.',
	facts: ['2–6 players', 'One deck', 'Race to 100'],
	HeroArt: RummyHeroArt,
	scoring: [
		'Whoever goes out wins the hand and scores the cards left in everyone else’s hand.',
		'Face cards count 10, aces 1, everything else its number.',
		'Went rummy? Laying down your whole hand in one turn doubles the hand.',
		'Everyone else scores 0 for the hand.',
	],
	houseRules: [
		'Once anyone reaches 100, the highest total wins. Change the target in any game.',
		'Tied for the lead? Deal another hand to break it.',
		'Late arrivals can join mid-game, starting from 0.',
		'Tap any hand to fix the count or delete it.',
	],
	description:
		'Free Rummy score keeper. Tally every hand, double it when someone goes rummy, race to 100 and crown a champ. Works offline, no sign-up.',
	empty: {
		title: 'No melds yet',
		hint: 'Shuffle up, deal the hands, flip one to start the discard pile, and start the first game.',
	},
}
