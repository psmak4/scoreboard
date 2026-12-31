import type { HowToPlay } from '@/lib/how-to-play'

/** Golf's full rules (six-card), for /golf/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Golf, the card game: deal six, flip two, swap your way to the lowest hand. Card values, pairs and nine holes.',
	intro: 'Golf is a card game where low score wins. You start with six cards face down, mostly unknown, and swap them one at a time for better ones. Each hand is a hole; after nine holes the lowest total takes the trophy.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 6 players with one standard 52-card deck. Use two decks shuffled together for 5 or more.',
				'Jokers are optional (see variations).',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Deal six cards face down to each player. Everyone arranges theirs in two rows of three, without looking.',
				'Put the rest face down as the draw pile and turn the top card up to start the discard pile.',
				'Each player flips any two of their cards face up.',
				'The player left of the dealer goes first.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			paragraphs: ['Take one card, from the draw pile or the top of the discard pile. Then:'],
			bullets: [
				'Swap it for any one of your six cards, face up or face down. The new card goes in face up and the old one goes on the discard pile face up.',
				'Or, if you drew from the draw pile and don’t want it, discard it. Your cards stay as they are.',
				'A card taken from the discard pile must be swapped in; you can’t just put it back.',
			],
		},
		{
			id: 'ending-a-hole',
			title: 'Ending a hole',
			paragraphs: [
				'The hole ends as soon as a player has all six cards face up. Everyone else turns their remaining cards face up and scores their hand. Many tables give every other player one more turn first, so agree before you start.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Add up your six cards. Two cards of the same rank in the same column (one above the other) cancel out to 0, whatever they are.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Ace', '1'],
					['2', '−2'],
					['3 to 10', 'Face value'],
					['Jack, Queen', '10'],
					['King', '0'],
					['Pair in a column', '0'],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Play nine holes (deals), passing the deal left each time. The lowest total after the last hole wins. Play eighteen for a longer round.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'One last turn: when someone’s cards are all face up, every other player gets one more turn before scoring.',
				'Flip on a discard: if you draw from the pile and don’t want the card, discard it and turn one of your face-down cards up.',
				'Four-card golf: a 2-by-2 grid. At the start, peek at your bottom two cards once instead of flipping two.',
				'Jokers in the deck count −2 each, but a pair of jokers usually still cancels to 0.',
				'Some tables let a pair of 2s keep its −4 rather than cancelling.',
				'Four of a kind (two matching columns) can be a −10 or −20 bonus.',
			],
		},
	],
	faq: [
		{
			question: 'Can I take the card I just discarded back?',
			answer: 'No. The discard pile only feeds the next player.',
		},
		{
			question: 'Do I have to flip a card if I discard the one I drew?',
			answer: 'Not in the basic rules: you discard it and your turn is over. Flipping one of your face-down cards is a common house rule, and it speeds the game up.',
		},
		{
			question: 'Do kings in a column still count as a pair?',
			answer: 'Yes, but a pair of kings is 0 either way, so a lone king is just as good.',
		},
	],
	sources: [
		{ label: 'Pagat', url: 'https://www.pagat.com/draw/golf.html' },
		{ label: 'Bicycle', url: 'https://bicyclecards.com/rules/six-card-golf' },
	],
}

export default rules
