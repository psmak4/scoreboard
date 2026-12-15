import { SkipBoHeroArt } from '@/components/skipbo/hero-art'
import type { GameAbout } from '@/lib/games'

/** Skip-Bo's landing page: hero banner, rules card, empty state and search description. */
export const SKIPBO_ABOUT: GameAbout = {
	tagline: 'Play up from 1 to 12, and be the first to empty your stockpile.',
	facts: ['2–6 players', 'Teams welcome', 'Race to 500'],
	HeroArt: SkipBoHeroArt,
	scoring: [
		'Whoever empties their stockpile first wins the hand.',
		'They score 25, plus 5 for every card left in the other stockpiles.',
		'Rather not count? Start a game that just counts hands won.',
	],
	houseRules: [
		'Once anyone reaches 500, the highest total wins. Change the target in any game.',
		'Pick points or hands won before the first hand. Hands-won games go to 3 by default.',
		'Playing in teams? Add each team as one player, like “Ann & Bob”, and count both partners’ stockpiles.',
		'Late arrivals can join mid-game. They start at 0.',
		'Tap any hand to fix it or delete it.',
	],
	description:
		'Free Skip-Bo score keeper. Score 25 plus 5 a card, race to 500 or just count hands won, with teams. Works offline, nothing to sign up for.',
	empty: {
		title: 'Nothing on the build piles',
		hint: 'Deal everyone a stockpile, five cards in hand, and start the first game.',
	},
}
