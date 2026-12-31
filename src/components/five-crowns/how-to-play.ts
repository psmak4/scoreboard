import type { HowToPlay } from '@/lib/how-to-play'

/** Five Crowns' full rules, for /five-crowns/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Five Crowns: eleven rounds, five suits, a new wild card each deal, books and runs, going out and scoring.',
	intro: 'Five Crowns is a rummy game with five suits and a twist: the hand size grows every round, and so does the wild card. Round 1 deals 3 cards with 3s wild, round 11 deals 13 with kings wild. Go out by arranging your whole hand into books and runs, and finish with the lowest total.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'1 to 7 players.',
				'A Five Crowns deck: two each of 3 through king in five suits (stars, hearts, clubs, spades and diamonds), plus six jokers. 116 cards.',
			],
		},
		{
			id: 'rounds',
			title: 'The eleven rounds',
			table: {
				columns: ['Round', 'Cards dealt and wild'],
				rows: [
					['1', '3 cards, 3s wild'],
					['2', '4 cards, 4s wild'],
					['3 to 8', 'One more each round: 5s up to 10s wild'],
					['9', '11 cards, jacks wild'],
					['10', '12 cards, queens wild'],
					['11', '13 cards, kings wild'],
				],
			},
			notes: ['Jokers are wild in every round.'],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'The deal moves left every round. Deal the round’s number of cards to each player.',
				'Put the rest face down as the draw pile and turn the top card up to start the discard pile.',
				'The player left of the dealer goes first.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Draw one card, from the draw pile or the top of the discard pile.',
				'Discard one card face up.',
				'If, after drawing, your whole hand fits into books and runs with one card left to discard, lay it all down and discard. You’ve gone out.',
			],
		},
		{
			id: 'books-runs',
			title: 'Books and runs',
			bullets: [
				'A book is three or more cards of the same rank, any suits: 7, 7, 7.',
				'A run is three or more cards in a row in the same suit: 8, 9, 10 of stars.',
				'Wild cards and jokers can stand in for any card in a book or run.',
				'Every card has to be in a book or run to go out; one hand can hold several.',
			],
		},
		{
			id: 'ending-a-round',
			title: 'Ending a round',
			paragraphs: [
				'Once someone goes out, everyone else gets one last turn. On it, they draw, lay down any books and runs they can, and discard. Whatever’s left in their hand counts against them.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			table: {
				columns: ['Card left in hand', 'Points'],
				rows: [
					['3 to 10', 'Face value'],
					['Jack', '11'],
					['Queen', '12'],
					['King', '13'],
					['The round’s wild card', '20'],
					['Joker', '50'],
				],
			},
			notes: ['Going out scores 0.'],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: ['After round 11, the lowest total wins. A tie is shared.'],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Count down from kings to 3s instead of up.',
				'Play only some of the rounds for a short game.',
			],
		},
	],
	faq: [
		{
			question: 'Can I go out on my first turn?',
			answer: 'Yes. If your dealt hand plus one drawn card makes books and runs with a card to spare, go out.',
		},
		{
			question: 'Can a book have two of the same card?',
			answer: 'Yes. The deck has two of everything, so two jacks of hearts and a jack of stars make a fine book.',
		},
		{
			question: 'Can I add to other players’ cards?',
			answer: 'No. Everyone lays down only their own books and runs. There’s no playing on anyone else’s.',
		},
	],
	sources: [
		{
			label: 'Five Crowns rules from its maker',
			url: 'https://fgbradleys.com/wp-content/uploads/rules/Five%20Crowns%20-%20rules.pdf',
		},
	],
}

export default rules
