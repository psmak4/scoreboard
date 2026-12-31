import { FarkleHeroArt } from '@/components/farkle/hero-art'
import type { GameAbout } from '@/lib/games'

/** Farkle's landing page: hero, quick rules and search description. */
export const FARKLE_ABOUT: GameAbout = {
	tagline: 'Roll six dice, keep the ones and fives, and know when to bank it.',
	facts: ['2+ players', 'Six dice', 'Race to 10,000'],
	HeroArt: FarkleHeroArt,
	scoring: [
		'A single 1 is 100 and a single 5 is 50.',
		'Three of a kind is 100 × the number, except three 1s, which are 300.',
		'Four of a kind 1,000, five of a kind 2,000, six of a kind 3,000.',
		'A 1–6 straight, three pairs, or four of a kind with a pair 1,500. Two triplets 2,500.',
		'Roll nothing that scores and you Farkle: the turn’s points are gone.',
	],
	houseRules: [
		'You enter each turn’s banked total, so any scoring table your table likes works.',
		'First to 10,000 sets off the final round: everyone else gets one more turn. Highest total wins, and ties share it.',
		'Your first bank needs 500 to get you on the board. Change it or turn it off in any game.',
		'Three Farkles in a row can cost 1,000. It’s off unless you turn it on.',
		'Late arrivals can join until the final round. Tap any turn to fix it.',
	],
	description:
		'Free Farkle score keeper. Bank points or Farkle each turn, race to 10,000, set your own house rules. Works offline.',
	empty: {
		title: 'Nobody’s rolled yet',
		hint: 'Grab six dice and a cup, then start the first game. Ones and fives, don’t get greedy.',
	},
}
