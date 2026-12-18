import { SkullKingHeroArt } from '@/components/skull-king/hero-art'
import type { GameAbout } from '@/lib/games'

/** Skull King's landing page: hero, quick rules and search description. */
export const SKULL_KING_ABOUT: GameAbout = {
	tagline: 'Bid your tricks, sink the Skull King, and bring home exactly what you promised.',
	facts: ['2–8 players', '10 rounds', 'High score wins'],
	HeroArt: SkullKingHeroArt,
	scoring: [
		'Round 1 deals 1 card, round 10 deals 10. Everyone bids how many tricks they’ll win.',
		'Make your bid exactly: 20 points a trick. Miss: lose 10 for every trick you’re off.',
		'Bid zero and take none: 10 points a card dealt. Take any: lose the same.',
		'Made your bid? Add bonuses: 14s 10 each (black 14 is 20), a mermaid taken by a pirate 20, a pirate taken by the Skull King 30, the Skull King taken by a mermaid 40.',
	],
	houseRules: [
		'Enter the bids before you play if you like, then the tricks. We do the math, bonuses included.',
		'After the last round, the highest total wins. Tied? You share the win.',
		'Pick a rulebook variant (Even Keeled, Whirlpool, Skirmish and more), Rascal’s scoring with cannonballs, or add the Loot, Kraken and White Whale.',
		'Every trick has to go to someone (the Kraken and White Whale can sink one), and the deck only has so many 14s, mermaids and pirates.',
		'Everyone joins before the first deal. Tap a round to fix it.',
	],
	description:
		'Free Skull King score keeper. Enter bids and tricks, add the bonuses, and we total all 10 rounds. Works offline.',
	empty: {
		title: 'No pirates aboard yet',
		hint: 'Deal one card each, pound the table three times: yo-ho-ho! Then show your bids.',
	},
}
