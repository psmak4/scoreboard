import { WildCardHeroArt } from '@/components/wild-card/hero-art'
import type { GameAbout } from '@/lib/games'

/** Wild Card's landing page: hero, quick rules and search description. */
export const WILD_CARD_ABOUT: GameAbout = {
	title: 'Wild Card: a Score Pad for Any Game',
	tagline: 'A blank score pad for whatever’s on the table tonight.',
	facts: ['1+ players', 'Any game', 'High or low wins'],
	HeroArt: WildCardHeroArt,
	scoring: [
		'Enter everyone’s points after each round. The pad keeps the running totals.',
		'Negative scores are fine. Leave someone blank if they sat a round out.',
		'Name the game, like “Wingspan” or “Pictionary”, so your saved games say what you played.',
	],
	houseRules: [
		'Pick whether the highest or the lowest total wins.',
		'Play to a target score, a set number of rounds, or until you call it with End game.',
		'Tied for the best total when it ends? You share the win.',
		'Late arrivals can join mid-game. The rounds they missed count as 0.',
		'Tap any round to fix a score or delete it.',
	],
	description:
		'Free blank score pad for any game. Add rounds, pick high or low wins, play to a target or set rounds. Works offline.',
	empty: {
		title: 'A fresh page',
		hint: 'Whatever you’re playing, start a game, add the players, and score the first round.',
	},
}
