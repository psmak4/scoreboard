import type { HowToPlay } from '@/lib/how-to-play'

/** Rook's full rules, for /rook/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Rook: the Rook deck, bidding for the nest, naming trump, the counters, getting set and scoring to 300.',
	intro: 'Rook is a classic trick-taking game for two teams of partners, played with its own deck of colored number cards and one black bird. Teams bid on how many points they can capture, the high bidder takes the nest and names trump, and every 5, 10, 14 and the Rook bird is worth points. The first team to 300 wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Four players in two teams. Partners sit across from each other.',
				'A Rook deck: cards 1 to 14 in four colors (red, yellow, green and black) plus the Rook bird card.',
				'For the official game, take out the 1s, 2s, 3s and 4s. That leaves 41 cards: 5 to 14 in each color, and the Rook.',
			],
		},
		{
			id: 'counters',
			title: 'The counters',
			paragraphs: [
				'Only some cards are worth points. Together they add up to 120 in every hand, so a team that takes all of them scores 120.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Each 5', '5'],
					['Each 10', '10'],
					['Each 14', '10'],
					['The Rook bird', '20'],
					['Everything else', '0'],
				],
			},
		},
		{
			id: 'deal',
			title: 'The deal',
			steps: [
				'Pick a dealer. The deal moves left after every hand.',
				'Deal nine cards to each player and five face down in the middle. Those five are the nest.',
				'If a card a 10 or higher is turned face up while dealing, deal again. For anything lower, any player can ask for a new deal.',
			],
		},
		{
			id: 'bidding',
			title: 'Bidding for the nest',
			steps: [
				'Starting left of the dealer, each player bids how many points their team will take, or passes. The lowest bid is 70.',
				'Every bid must be at least 5 more than the last, and bids always end in 0 or 5. The most anyone can bid is 120.',
				'Once you pass, you’re out of the bidding for that hand. It goes around until three players have passed.',
				'The high bidder picks up the nest, then sets any five cards aside face down. Those cards go to whoever wins the last trick.',
				'The high bidder names trump: red, yellow, green or black.',
			],
		},
		{
			id: 'playing',
			title: 'Playing the tricks',
			bullets: [
				'The player left of the dealer leads the first trick.',
				'Follow the color led if you can. If you can’t, play anything, including trump.',
				'Cards rank 14 high down to 5 low. The highest trump wins the trick, otherwise the highest card of the color led. The winner leads next.',
				'The Rook bird is the highest trump. You can play it at any time, even when you could follow the color led. If the Rook is led, everyone plays trump if they can. If trump is led and the Rook is your only trump, you have to play it.',
				'Whoever wins the last trick also takes the five cards from the nest, counters and all.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'After the last trick, each team counts the counters in the tricks it won.',
			],
			table: {
				columns: ['Result', 'Points'],
				rows: [
					['Bidders take at least their bid', 'Each team scores the counters it took'],
					['Bidders fall short (set)', 'Bidders lose the amount they bid'],
					['The other team, either way', 'Scores the counters it took'],
				],
			},
			notes: ['A team can go below zero. Keep playing; it can climb back.'],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The first team to reach 300 points at the end of a hand wins. If both teams get there on the same hand, the higher score wins; if they’re tied, play another hand. Many families play to 500 instead.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Kentucky Rook: keep the 1s in as the highest card of each color, worth 15 points each. A hand holds 180 points, bids usually open at 100, and games go to 500.',
				'Last-trick bonus: add 20 points for taking the last trick, for 200 in a hand.',
				'The Rook as the lowest trump, or ranked between the 10 and the 11, and played only when you can’t follow color.',
				'Stuck dealer: if everyone passes, the dealer has to take the bid at the minimum.',
				'Call Partner: four players with no fixed teams. The high bidder names a card, and whoever holds it is their partner for the hand.',
			],
		},
	],
	faq: [
		{
			question: 'Can I put counters in the nest?',
			answer: 'Under the official rules, yes. Whoever wins the last trick takes the nest and every counter in it, so burying points there is a gamble on taking that trick. Some tables don’t allow counters in the nest.',
		},
		{
			question: 'Does the other team score if the bidders get set?',
			answer: 'Yes. The defenders always score the counters they took. Only the bidding team loses its bid.',
		},
		{
			question: 'What happens if everyone passes?',
			answer: 'Tables play it differently. Most either throw the hand in and deal again, or make the dealer take it at the lowest bid.',
		},
		{
			question: 'Is the Rook a trump card?',
			answer: 'Yes. Whatever color is trump, the Rook bird belongs to it and beats every other card.',
		},
	],
	sources: [
		{
			label: 'Hasbro’s Rook rules',
			url: 'https://www.hasbro.com/common/documents/dad2886e1c4311ddbd0b0800200c9a66/A4D5F85C19B9F36910434A2037C24C78.pdf',
		},
		{ label: 'Pagat', url: 'https://www.pagat.com/kt5/rook.html' },
	],
}

export default rules
