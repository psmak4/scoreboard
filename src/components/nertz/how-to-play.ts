import type { HowToPlay } from '@/lib/how-to-play'

/** Nertz's full rules, for /nertz/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Nertz: deal your Nertz pile, race everyone to the center piles, and score +1 per card, −2 per card left.',
	intro: 'Nertz is competitive solitaire with no turns. Everyone plays at once, racing to empty their Nertz pile and build shared piles in the middle. Hands are fast and loud, and the first to 100 points wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Two or more players. Six to eight fits around a big table.',
				'A full 52-card deck for each player, every deck with a different back so they can be sorted after each hand.',
				'Room in the middle of the table for a lot of piles.',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			paragraphs: ['Everyone shuffles their own deck and deals their own layout:'],
			steps: [
				'Count 13 cards face down into a pile, then flip it face up. This is your Nertz pile; only the top card is in play.',
				'Deal four cards face up in a row beside it. These are your work piles.',
				'Hold the rest of the deck face down. This is your stock.',
				'When everyone is ready, someone says “Go!” and everyone plays at once.',
			],
		},
		{
			id: 'playing',
			title: 'Playing a hand',
			paragraphs: [
				'Nobody takes turns. Play as fast as you can, one hand only, moving one card at a time.',
			],
			bullets: [
				'Any ace goes to the middle to start a center pile. Anyone can build on any center pile, in suit, from ace up to king.',
				'Your work piles build down in alternating colors, like solitaire: a red 6 on a black 7. You can move a whole stack from one work pile to another.',
				'An empty work pile can be filled with any card, usually the top of your Nertz pile.',
				'Turn your stock three cards at a time onto a waste pile. The top waste card can go to the center or onto a work pile.',
				'When you run through your stock, turn the waste pile over and keep going.',
				'When your Nertz pile is empty, you can shout “Nertz!” and the hand stops for everyone.',
			],
		},
		{
			id: 'stuck',
			title: 'When everyone’s stuck',
			paragraphs: [
				'Sometimes nobody can move. If everyone agrees they’re stuck, each player turns their waste pile back over into their stock, moves the top card to the bottom, and play starts again. If that still doesn’t free anything, end the hand and score it as it stands.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Sort the center piles back into decks by their backs. Then each player scores:',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Each card you played to the center', '+1'],
					['Each card left in your Nertz pile', '−2'],
				],
			},
			bullets: [
				'Cards on your work piles, stock and waste don’t count either way.',
				'The best possible hand is +52 and the worst is −26.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Keep dealing hands until someone reaches 100. The highest total wins. Tied for the lead? Play another hand.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Play to 150 or 200 for a longer game, or 50 for a quick one.',
				'Five work piles instead of four makes the game a little easier.',
				'Some tables turn the stock one card at a time instead of three.',
				'Teams of two can share a layout, one player on the stock and one on the rest.',
			],
		},
	],
	faq: [
		{
			question: 'Is Nertz the same as Pounce or Racing Demon?',
			answer: 'Pretty much. Nerts, Pounce, Racing Demon and Peanuts are regional names for the same race-to-the-middle solitaire. Pile sizes and scores vary a little from table to table.',
		},
		{
			question: 'What happens if two people play on a center pile at once?',
			answer: 'The card that lands first stays. The other player takes theirs back.',
		},
		{
			question: 'Do I have to shout “Nertz” to end the hand?',
			answer: 'Yes. Emptying your Nertz pile ends the hand only when you call it, and everyone stops right away. You can hold off and keep playing cards to the center for more points.',
		},
	],
	sources: [{ label: 'Pagat', url: 'https://www.pagat.com/patience/nerts.html' }],
}

export default rules
