import type { HowToPlay } from '@/lib/how-to-play'

/** Skyjo's full rules, for /skyjo/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Skyjo: setting up your grid of 12, swapping and flipping cards, clearing columns, ending the round and doubling.',
	intro: 'Skyjo is a light card game for 2 to 8 players where you try to end up with the lowest total in front of you. Everyone has a grid of 12 face-down cards and swaps and flips them, a turn at a time, hoping for minus cards and matching columns. When someone reaches 100, the lowest total wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 8 players. Everyone plays for themselves.',
				'A Skyjo deck of 150 cards, numbered from −2 to 12.',
				'Something to keep score with. That’s us.',
			],
			table: {
				columns: ['Card', 'How many'],
				rows: [
					['−2', '5'],
					['−1', '10'],
					['0', '15'],
					['1 to 12', '10 of each'],
				],
			},
		},
		{
			id: 'setup',
			title: 'Setting up',
			steps: [
				'Shuffle and deal 12 cards face down to each player.',
				'Everyone lays theirs out in a grid of three rows and four columns, without looking.',
				'Put the rest face down as the draw pile, and turn its top card over to start the discard pile.',
				'Everyone turns over any two of their own cards. Whoever’s two add up to the most goes first, and play goes clockwise.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			paragraphs: ['On your turn, do one of these:'],
			bullets: [
				'Take the top card of the discard pile and swap it for any card in your grid, face up or face down. The card you replaced goes face up on the discard pile.',
				'Draw the top card of the draw pile. Either swap it for any card in your grid the same way, or discard it and turn over one of your face-down cards.',
			],
			notes: [
				'A card you swap in always goes face up. You can swap out a card you’ve never looked at.',
			],
		},
		{
			id: 'columns',
			title: 'Clearing a column',
			paragraphs: [
				'If one of your columns ever shows three of the same card, face up, discard all three. That column is gone and scores nothing. It’s the best way to get rid of high cards, and a column of 12s is a big swing.',
			],
		},
		{
			id: 'ending-the-round',
			title: 'Ending a round',
			steps: [
				'The round ends when someone turns over the last card in their grid, so every card they have is face up.',
				'Every other player gets one more turn.',
				'Then everyone turns over whatever is still face down, clears any matching columns, and adds up the cards left in their grid.',
			],
			paragraphs: [
				'Careful about ending it: if the player who ended the round doesn’t have the lowest score on their own (a tie counts against them), their score for the round is doubled. This only happens when their score is above 0.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Each card counts its number, so a −2 takes 2 off and a 12 adds 12. Add every round’s score to your total. A grid can score anywhere from −16 to 140, and the app won’t take a score no grid can make.',
			],
			table: {
				columns: ['Example', 'Score'],
				rows: [
					['Cards left: 5, 0, −1, 3, 8, 2, −2, 4, 1', '20'],
					['Same grid, and you ended the round without the lowest score', '40'],
					['A column of three 9s', '0 (cleared)'],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Deal a new round after each one, with the player who ended the last round going first. As soon as anyone’s total reaches 100 at the end of a round, the game is over and the lowest total wins. If the lowest is tied, those players share the win.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Play to 50 for a quick game, or 150 for a long one.',
				'Some tables skip the doubling rule, or don’t double when the ender ties for the lowest.',
				'Some tables also clear a matching row of four.',
			],
		},
	],
	faq: [
		{
			question: 'What if the player who ended the round ties for the lowest?',
			answer: 'Their score doubles. They need the lowest score on their own to avoid it, unless their score is 0 or below.',
		},
		{
			question: 'Do I have to clear a matching column?',
			answer: 'Yes. As soon as a column shows three of the same card face up, discard it, even if they’re minus cards.',
		},
		{
			question: 'Can I look at my face-down cards?',
			answer: 'No. You only see a card when you turn it over, or when it goes to the discard pile after you swap it out.',
		},
	],
	sources: [
		{
			label: 'Magilano’s Skyjo rules',
			url: 'https://www.philibertnet.com/fr/product/attachment/5943',
		},
	],
}

export default rules
