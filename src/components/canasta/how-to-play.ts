import type { HowToPlay } from '@/lib/how-to-play'

/** Canasta's full rules (classic), for /canasta/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Canasta: melds and canastas, wild cards, red and black threes, taking the pile, going out and scoring to 5,000.',
	intro: 'Canasta is a rummy game played with two decks, best with four players as two teams of partners. You meld cards of the same rank, building toward canastas of seven, and race to go out. Bonuses add up fast, and the first side to 5,000 wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'4 players as two partnerships (partners sit across), or 2 or 3 playing on their own.',
				'Two standard decks plus four jokers, 108 cards, shuffled together.',
			],
		},
		{
			id: 'card-values',
			title: 'Card values',
			paragraphs: [
				'Jokers and 2s are wild. Card values matter for your opening meld and your score.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Joker', '50'],
					['Ace, 2', '20'],
					['King down to 8', '10'],
					['7 down to 4, black 3', '5'],
					['Red 3', '100 bonus (see below)'],
				],
			},
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Deal 11 cards each with four players (13 with three, 15 with two).',
				'Put the rest face down as the stock and turn the top card up to start the discard pile. If it’s a wild card or a red 3, turn up another on top of it.',
				'Red 3s don’t stay in your hand: whenever you get one, lay it face up in front of you and draw a replacement.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Draw the top card of the stock, or take the whole discard pile (see below).',
				'Meld if you can and want to: lay down sets of three or more cards of the same rank, or add cards to your side’s melds.',
				'Discard one card face up.',
			],
		},
		{
			id: 'melds',
			title: 'Melds and canastas',
			bullets: [
				'A meld is 3 or more cards of the same rank. It needs at least two natural cards and can have no more than three wilds.',
				'Partners share melds. You can add to any meld your side has on the table.',
				'A canasta is a meld of seven cards. Natural (no wilds) is worth 500; mixed (with wilds) is 300.',
				'Black 3s can only be melded when you go out, and never with wilds.',
				'Your side’s first meld of each hand has to total enough points: 50 normally, 90 once you have 1,500, 120 from 3,000, and just 15 when you’re below zero.',
			],
		},
		{
			id: 'the-pile',
			title: 'Taking the discard pile',
			bullets: [
				'To take the pile, you must use its top card right away in a meld, either with two matching naturals from your hand, with one matching natural and a wild card, or by adding it to one of your side’s melds. Then the whole pile is yours.',
				'The pile is frozen while it has a wild card in it (or a red 3 turned up at the start), and for your side until you’ve made your first meld. A frozen pile can only be taken with two natural cards matching the top card.',
				'A black 3 or a wild card on top blocks the next player from taking the pile at all.',
			],
		},
		{
			id: 'going-out',
			title: 'Going out',
			paragraphs: [
				'You can go out once your side has at least one canasta, by melding all your cards (with or without a final discard). With partners, you can ask “Partner, may I go out?” and must follow the answer. Going out concealed, melding your whole hand at once without having melded before, is worth extra.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			table: {
				columns: ['For each side', 'Points'],
				rows: [
					['Natural canasta', '500'],
					['Mixed canasta', '300'],
					['Each red 3', '100 (all four: 800)'],
					['Going out', '100'],
					['Going out concealed', '200'],
					['Cards melded', '+ their values'],
					['Cards left in hands', '− their values'],
				],
			},
			notes: [
				'A side that hasn’t melded anything when the hand ends loses its red 3s’ points instead of gaining them.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: ['Keep dealing until a side reaches 5,000. The highest total wins.'],
		},
	],
	faq: [
		{
			question: 'Can I take the pile to start my first meld?',
			answer: 'Yes, but the top card plus cards from your hand have to reach your opening meld requirement, and the pile counts as frozen until your side has melded.',
		},
		{
			question: 'What happens if the stock runs out?',
			answer: 'Play continues as long as each player can take the discard to add to a meld. When nobody can, the hand ends with no going-out bonus.',
		},
		{
			question: 'Do two-player games draw one card or two?',
			answer: 'Two-player Canasta usually draws two cards from the stock and discards one, and needs two canastas to go out.',
		},
	],
	sources: [
		{ label: 'Pagat', url: 'https://www.pagat.com/rummy/canasta.html' },
		{ label: 'Bicycle', url: 'https://bicyclecards.com/rules/canasta' },
	],
}

export default rules
