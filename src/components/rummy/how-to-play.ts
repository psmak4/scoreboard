import type { HowToPlay } from '@/lib/how-to-play'

/** Rummy's full rules, for /rummy/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Rummy: the deal, drawing and discarding, sets and runs, laying off, going out, going rummy and scoring.',
	intro: 'Rummy is the classic draw-and-discard card game. Collect sets of the same rank and runs in the same suit, lay them on the table, and be the first to get rid of every card. Whoever goes out scores the cards left in everyone else’s hands.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: ['2 to 6 players.', 'A standard 52-card deck, no jokers. Aces are low.'],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Deal 10 cards each for two players, 7 each for three or four, or 6 each for five or six.',
				'Put the rest face down as the stock and turn the top card up to start the discard pile.',
				'The player left of the dealer goes first.',
			],
		},
		{
			id: 'melds',
			title: 'Sets and runs',
			bullets: [
				'A set is three or four cards of the same rank: 9, 9, 9.',
				'A run is three or more cards in a row in the same suit: 4, 5, 6 of hearts. Aces are low, so A-2-3 works but Q-K-A doesn’t.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Draw one card: the top of the stock, or the top of the discard pile.',
				'Lay down any sets or runs you have, if you want to.',
				'Lay off cards onto any melds on the table, yours or anyone else’s: a fourth 9 on a set of 9s, or a 7 of hearts on the 4-5-6.',
				'Discard one card face up. If you drew from the discard pile, you can’t throw back the same card.',
			],
		},
		{
			id: 'going-out',
			title: 'Going out',
			paragraphs: [
				'The hand ends when someone gets rid of their last card, by melding, laying off or discarding it. If the stock runs out first, turn the discard pile over (without shuffling) and keep going.',
				'Going rummy means laying down your whole hand in one turn without having melded anything before.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Whoever went out scores the value of every card still in the other players’ hands. Going rummy doubles it.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Jack, Queen, King', '10'],
					['2 to 10', 'Face value'],
					['Ace', '1'],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Deal hands until a player reaches the target (100 is common), and the highest total wins.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Aces high or low: some tables allow Q-K-A runs, or even K-A-2 around the corner.',
				'One meld a turn: some rules let you lay down only one new set or run each turn.',
				'Going rummy earns a flat 10-point bonus instead of doubling, or nothing extra.',
				'Rummy 500: everyone scores the cards they melded, minus the cards left in hand.',
				'Each player scores their own deadwood against themselves, and the lowest total wins.',
				'You must discard to go out, so you can’t finish by melding your last card.',
			],
		},
	],
	faq: [
		{
			question: 'Can I lay off on another player’s melds?',
			answer: 'Yes, in standard Rummy you can add cards to any meld on the table.',
		},
		{
			question: 'Do I have to discard to go out?',
			answer: 'Not in the basic rules: melding or laying off your last card ends the hand. Some tables require a final discard.',
		},
		{
			question: 'Can I take a card from deep in the discard pile?',
			answer: 'Not in basic Rummy, only the top card. Picking up deeper cards (along with everything above them) is a Rummy 500 rule.',
		},
	],
	sources: [
		{ label: 'Bicycle', url: 'https://bicyclecards.com/how-to-play/rummy-rum/' },
		{ label: 'Pagat', url: 'https://www.pagat.com/rummy/rummy.html' },
	],
}

export default rules
