import type { HowToPlay } from '@/lib/how-to-play'

/** Spades' full rules, for /spades/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Spades: dealing, bidding with your partner, nil and blind nil, breaking spades, bags and scoring to 500.',
	intro: 'Spades is a trick-taking game for two teams of partners. Each hand, everyone bids how many tricks they’ll take, and spades always beat the other suits. Make your team’s bid without taking too many extra tricks, and be the first team to 500.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Four players in two teams. Partners sit across from each other.',
				'A standard 52-card deck, no jokers. Aces are high.',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Pick a dealer. The deal moves left after every hand.',
				'Deal all 52 cards, 13 to each player.',
				'Everyone sorts their hand and gets ready to bid.',
			],
		},
		{
			id: 'bidding',
			title: 'Bidding',
			paragraphs: [
				'Starting left of the dealer, each player says how many tricks they think they’ll take, from 1 to 13. Partners add their bids together: that’s the team’s contract for the hand.',
			],
			bullets: [
				'Nil is a bid of zero: you promise to take no tricks at all. Your partner’s bid stands on its own.',
				'Blind nil is a nil bid made before looking at your cards, for double the points. Many tables only allow it when a team is behind by 100 or more.',
			],
		},
		{
			id: 'playing',
			title: 'Playing the tricks',
			bullets: [
				'The player left of the dealer leads the first trick.',
				'Everyone must follow the suit that was led if they can. If you can’t, play any card, including a spade.',
				'The highest spade wins the trick. With no spades in it, the highest card of the suit led wins.',
				'You can’t lead a spade until spades are “broken” (someone played one on another suit), unless you have nothing but spades.',
				'Whoever wins a trick leads the next one. Keep playing until all 13 tricks are taken.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			table: {
				columns: ['Result', 'Points'],
				rows: [
					['Make your bid', '10 per trick bid'],
					['Each extra trick (a bag)', '+1'],
					['Take fewer than you bid (set)', '−10 per trick bid'],
					['Every 10 bags you collect', '−100'],
					['Nil made / failed', '+100 / −100'],
					['Blind nil made / failed', '+200 / −200'],
				],
			},
			bullets: [
				'Tricks taken by a player who bid nil don’t count toward the partner’s bid.',
				'Bags carry over from hand to hand until they reach 10.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The first team to reach 500 wins. If both teams cross it on the same hand, the higher score wins; if they’re tied, play another hand.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Play to 300 for a shorter game, or end it when a team falls to −500.',
				'Jokers in, with a big and little joker as the two highest spades (take out the 2s of hearts and clubs).',
				'The 2 of clubs leads the first trick.',
				'Ten for 200: a team bid of 10 scores 200 instead of 100, or loses 200. Some tables pay extra for taking all 13 tricks, a “Boston.”',
				'Some rules score 0 when you miss your bid, instead of taking points off.',
			],
		},
	],
	faq: [
		{
			question: 'Can partners talk about their hands during bidding?',
			answer: 'Not about the cards you hold. Each player just says a number, though some tables let partners hint loosely at how many tricks they expect.',
		},
		{
			question: 'Why do bags cost points?',
			answer: 'To stop teams from bidding low and taking whatever comes. Each extra trick is a point now, but every tenth one costs 100.',
		},
		{
			question: 'What happens when a nil bidder is forced to take a trick?',
			answer: 'The nil fails for −100 (or −200 blind). Those tricks also count as bags for the team, but don’t help the partner make their bid.',
		},
	],
	sources: [
		{ label: 'Pagat', url: 'https://www.pagat.com/boston/spades.html' },
		{ label: 'Bicycle', url: 'https://bicyclecards.com/how-to-play/spades/' },
	],
}

export default rules
