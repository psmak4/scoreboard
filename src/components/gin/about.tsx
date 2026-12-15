import { GinHeroArt } from '@/components/gin/hero-art'
import type { GameAbout } from '@/lib/games'

/** Gin Rummy's landing page: hero banner, rules card, empty state and search description. */
export const GIN_ABOUT: GameAbout = {
	tagline: 'Meld your ten, knock low or go gin, then let the bonuses pile on.',
	facts: ['2 players', 'One deck', 'Race to 100'],
	HeroArt: GinHeroArt,
	scoring: [
		'Knock: you score the difference between their deadwood and yours.',
		'Gin (no deadwood at all): their deadwood plus 25.',
		'Undercut: if they match or beat your knock, they score the difference plus 25.',
		'At the end: +25 for every hand won, and +100 to the winner (+200 for a shutout).',
	],
	houseRules: [
		'First to 100 wins. Change the target in any game.',
		'Tied at the top? Keep dealing until someone pulls ahead.',
		'Bonuses come at the end, so they don’t count toward reaching 100.',
		'A hand that ends in a draw isn’t scored. Tap any hand to fix or delete it.',
	],
	description:
		'Free Gin Rummy score keeper. Log every knock, gin and undercut, race to 100 and get the box and game bonuses tallied for you. Works offline.',
	empty: {
		title: 'Nobody’s knocked yet',
		hint: 'Find an opponent, deal ten cards each, and turn up the first discard.',
	},
}
