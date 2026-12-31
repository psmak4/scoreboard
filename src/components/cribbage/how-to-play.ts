import type { HowToPlay } from '@/lib/how-to-play'

/** Cribbage's full rules, for /cribbage/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Cribbage: the deal, the crib, pegging to 31, counting fifteens, pairs, runs and flushes, and racing to 121.',
	intro: 'Cribbage is a classic two-player card game scored on a peg board. You score twice every hand, once while playing cards and once when counting your hand, and race your pegs around the board. First to 121 wins, right on the spot.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Two players (three, or four as two teams, also work).',
				'A standard 52-card deck and a cribbage board with pegs. Or a score keeper.',
			],
		},
		{
			id: 'setup',
			title: 'The deal and the crib',
			steps: [
				'Cut the deck; low card deals first. The deal alternates every hand.',
				'Deal six cards each (two players). With three, deal five each and one card to the crib.',
				'Everyone puts two cards face down into the crib (one each with three). The crib is a bonus hand that belongs to the dealer.',
				'The player left of the dealer cuts, and the dealer turns up the top card of the bottom half. That’s the starter. If it’s a jack, the dealer pegs 2 for “his heels.”',
			],
		},
		{
			id: 'pegging',
			title: 'The play (pegging)',
			paragraphs: [
				'Starting left of the dealer, players take turns laying one card face up in front of themselves and calling out the running total. Face cards count 10, aces 1. The total can’t go over 31.',
			],
			table: {
				columns: ['During the play', 'Points'],
				rows: [
					['Bring the total to exactly 15', '2'],
					['Bring the total to exactly 31', '2'],
					['Pair (same rank as the last card)', '2'],
					['Three of a kind in a row', '6'],
					['Four of a kind in a row', '12'],
					['Run of 3 or more (any order)', '1 per card'],
					['Go, or the last card under 31', '1'],
				],
			},
			bullets: [
				'If you can’t play without going over 31, say “Go.” The other player keeps playing as long as they can, then pegs 1 for the go (or 2 for hitting 31).',
				'After a go or a 31, the count starts again at zero with the remaining cards.',
				'Peg as soon as you score, moving your back peg ahead of your front one.',
			],
		},
		{
			id: 'the-show',
			title: 'The show (counting hands)',
			paragraphs: [
				'Everyone picks up their four cards and counts them together with the starter, in order: the player left of the dealer first, the dealer last, then the dealer counts the crib.',
			],
			table: {
				columns: ['In your hand', 'Points'],
				rows: [
					['Each combination that adds to 15', '2'],
					['Each pair', '2'],
					['Each run of 3 or more', '1 per card'],
					['Four cards of one suit in hand', '4 (5 with the starter)'],
					['Jack of the starter’s suit (his nobs)', '1'],
				],
			},
			bullets: [
				'The crib only scores a flush if all four crib cards and the starter share a suit, for 5.',
				'The best possible hand is 29: three 5s and the jack of the fourth suit, with the fourth 5 as the starter.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The first player to peg 121 wins immediately, even mid-hand. That’s why the order of counting matters: the player left of the dealer counts first and can win before the dealer counts at all.',
				'A loser who hasn’t passed 90 is skunked, and one who hasn’t passed 60 is double skunked. Many tables count a skunk as two games won.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Muggins: if a player misses points in their count, the opponent can call “Muggins” and take them.',
				'Four players play as two teams of partners, five cards each, one into the crib.',
				'Short game to 61, once around the board.',
			],
		},
	],
	faq: [
		{
			question: 'Can a run in pegging be out of order?',
			answer: 'Yes. A 4, then a 6, then a 5 is a run of three. It just has to be the last cards played, with nothing breaking them up.',
		},
		{
			question: 'Is 19 a real cribbage hand?',
			answer: 'No hand can score 19 (or 25, 26 or 27), so players joke that a hand worth nothing is “19.”',
		},
		{
			question: 'Who gets the crib?',
			answer: 'The dealer, every hand. That’s why the deal alternates, and why you throw good cards into your own crib and bad ones into your opponent’s.',
		},
	],
	sources: [
		{
			label: 'American Cribbage Congress',
			url: 'https://www.cribbage.org/NewSite/rules/rulebook_2020.pdf',
		},
		{ label: 'Bicycle', url: 'https://bicyclecards.com/rules/cribbage' },
		{ label: 'Pagat', url: 'https://www.pagat.com/adders/crib6.html' },
	],
}

export default rules
