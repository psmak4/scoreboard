import type { HowToPlay } from '@/lib/how-to-play'

/** Gin Rummy's full rules, for /gin/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Gin Rummy: melds and deadwood, knocking at 10, going gin, laying off, undercuts and scoring to 100.',
	intro: 'Gin Rummy is a two-player rummy game about cutting your deadwood, the cards that don’t fit into sets or runs. Knock when your deadwood is low enough, or go gin with none at all. Score the difference in deadwood each hand, and race to 100.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: ['Two players.', 'A standard 52-card deck, no jokers. Aces are low.'],
		},
		{
			id: 'card-values',
			title: 'Melds and deadwood',
			bullets: [
				'A meld is a set (three or four of a rank) or a run (three or more in a row, same suit). A-2-3 is a run; Q-K-A isn’t.',
				'Deadwood is every card that isn’t in a meld. Each card belongs to only one meld.',
			],
			table: {
				columns: ['Deadwood card', 'Points'],
				rows: [
					['Jack, Queen, King', '10'],
					['2 to 10', 'Face value'],
					['Ace', '1'],
				],
			},
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Deal 10 cards each. Put the rest face down as the stock and turn the top card up as the first discard.',
				'The non-dealer can take that upcard or pass. If they pass, the dealer can take it or pass. If both pass, the non-dealer draws from the stock to begin.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Draw one card from the stock or the discard pile.',
				'Discard one card face up, or knock.',
			],
		},
		{
			id: 'knocking',
			title: 'Knocking and going gin',
			bullets: [
				'You can knock when your deadwood totals 10 or less after drawing. Discard face down, then lay out your melds and deadwood.',
				'Going gin means knocking with no deadwood at all.',
				'After a knock (but not gin), your opponent lays out their melds and can lay off their deadwood onto your melds, lowering their count.',
				'If the stock gets down to two cards and nobody has knocked, the hand is a draw and nobody scores.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring a hand',
			table: {
				columns: ['How it ended', 'Points'],
				rows: [
					['Knock, and your deadwood is lower', 'The difference, to the knocker'],
					['Gin', 'Opponent’s deadwood + 25'],
					[
						'Undercut (opponent ties or beats the knock)',
						'The difference + 25, to the opponent',
					],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The first player to reach 100 wins. Then add the end-of-game bonuses: 25 for every hand each player won (a box or line bonus), and 100 for winning the game. If the loser didn’t score at all, it’s a shutout and the game bonus doubles.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Oklahoma Gin: the first upcard sets the knock limit for the hand, and a spade upcard doubles the score.',
				'Big gin: knocking with all 11 cards in melds after drawing scores a bigger bonus, often 31.',
				'Lower bonuses: many rulebooks give 20 for gin, 10 for an undercut and 20 for each hand won, instead of 25 for each.',
			],
		},
	],
	faq: [
		{
			question: 'Can I lay off cards when my opponent goes gin?',
			answer: 'No. Laying off is only allowed after a regular knock.',
		},
		{
			question: 'Do I have to knock as soon as I can?',
			answer: 'No. Holding on to try for gin is a common strategy, but you risk your opponent knocking first.',
		},
		{
			question: 'Can I take the discard and throw it right back?',
			answer: 'No. You can’t discard the card you just picked up from the discard pile in the same turn.',
		},
	],
	sources: [
		{ label: 'Pagat', url: 'https://www.pagat.com/rummy/ginrummy.html' },
		{ label: 'Wikipedia (25-point bonuses)', url: 'https://en.wikipedia.org/wiki/Gin_rummy' },
	],
}

export default rules
