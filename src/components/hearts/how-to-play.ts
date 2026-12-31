import type { HowToPlay } from '@/lib/how-to-play'

/** Hearts' full rules, for /hearts/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Hearts: passing three cards, leading the 2 of clubs, breaking hearts, the queen of spades and shooting the moon.',
	intro: 'Hearts is a trick-taking game where you try not to win tricks, at least not ones with hearts or the queen of spades in them. Every point is bad. When someone reaches 100, the lowest score wins, unless someone takes every bad card and shoots the moon.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'3 to 6 players, best with 4. Everyone plays for themselves.',
				'A standard 52-card deck. Aces are high.',
				'Take out low cards so everyone gets the same number: the 2 of diamonds with 3 players, or the 2 of diamonds and 2 of clubs with 5. With 6, take out four low clubs and diamonds.',
			],
		},
		{
			id: 'setup',
			title: 'Dealing and passing',
			steps: [
				'Deal out the whole deck, one at a time. With four players everyone gets 13.',
				'Everyone picks three cards to pass face down. In a four-player game you pass to the left on the first hand, right on the second, across on the third, and hold (no pass) on the fourth, then repeat.',
				'Pick up the cards passed to you only after you’ve passed your own.',
			],
		},
		{
			id: 'playing',
			title: 'Playing the tricks',
			bullets: [
				'Whoever has the 2 of clubs leads it to the first trick. If you took it out, the lowest club left leads.',
				'Follow the suit led if you can. If you can’t, play anything, which is your chance to dump hearts or the queen of spades on someone.',
				'The highest card of the suit led wins the trick. There’s no trump.',
				'Nobody can play a heart or the queen of spades on the first trick, unless they have nothing else.',
				'You can’t lead hearts until hearts are “broken” (someone played one on another suit), unless you have only hearts left.',
				'The winner of each trick leads the next.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'After all the tricks are played, everyone counts the points in the tricks they took. There are 26 in every hand.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Each heart', '1'],
					['Queen of spades', '13'],
					['Every other card', '0'],
				],
			},
		},
		{
			id: 'shooting-the-moon',
			title: 'Shooting the moon',
			paragraphs: [
				'Take all 13 hearts and the queen of spades in one hand and you’ve shot the moon: you score 0 and every other player takes 26. Some tables let the shooter choose to subtract 26 from their own score instead.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Keep dealing hands until someone reaches 100 points. The player with the lowest total wins. If the lowest is tied, play another hand.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Jack of diamonds: whoever takes it scores −10.',
				'Play to 50 for a quicker game.',
				'Some tables allow points on the first trick, or let hearts be led any time.',
			],
		},
	],
	faq: [
		{
			question: 'Does the queen of spades break hearts?',
			answer: 'It depends on the table. Bicycle’s rules say yes: once the queen has been discarded, hearts can be led. Others say only a heart breaks hearts, so agree before you start.',
		},
		{
			question: 'Can I lead the queen of spades?',
			answer: 'Yes, any time spades are allowed to be led. It’s a classic way to flush out whoever is holding the ace or king.',
		},
		{
			question: 'What if I take every heart but someone else gets the queen?',
			answer: 'No moon. You score your 13 hearts, and they score 13 for the queen.',
		},
	],
	sources: [
		{ label: 'Bicycle', url: 'https://bicyclecards.com/rules/hearts' },
		{ label: 'Pagat', url: 'https://www.pagat.com/reverse/hearts.html' },
	],
}

export default rules
