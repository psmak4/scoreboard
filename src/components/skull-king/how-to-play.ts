import type { HowToPlay } from '@/lib/how-to-play'

/** Skull King's full rules, for /skull-king/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Skull King: bidding, the special cards, who wins a trick, scoring, bonuses, Rascal’s scoring and variants.',
	intro: 'Skull King is a pirate trick-taking game for 2 to 8 players over 10 rounds. Round 1 deals 1 card, round 10 deals 10. Each round, everyone bids how many tricks they’ll win, all at once. Nail your bid exactly to score, and grab bonus cards along the way. The highest total after round 10 wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 8 players.',
				'A Skull King deck: four suits numbered 1 to 14 (green parrots, purple maps, yellow chests and black Jolly Rogers, which are trump), plus 5 pirates, the Tigress, the Skull King, 2 mermaids and 5 escapes. 70 cards.',
				'Optional expansion cards: 2 loot, the Kraken and the White Whale.',
			],
		},
		{
			id: 'setup',
			title: 'Dealing and bidding',
			steps: [
				'Deal 1 card to each player in round 1, 2 in round 2, and so on up to 10 in round 10.',
				'Everyone looks at their hand and decides how many tricks they’ll win.',
				'Pound the table three times chanting “Yo-ho-ho!”, then everyone shows their bid with their fingers at once. Zero is a fist.',
				'Write the bids down. The player left of the dealer leads the first trick.',
			],
			notes: [
				'With 8 players the deck runs short, so deal 8 cards in rounds 9 and 10 as well.',
			],
		},
		{
			id: 'tricks',
			title: 'Playing a trick',
			steps: [
				'The leader plays any card. Everyone else plays one card in turn.',
				'If the trick opens with a numbered card, that’s the suit to follow. If it opens with an escape, the next numbered card sets it. If it opens with a pirate, a mermaid or the Skull King, there’s no suit to follow.',
				'Follow the suit if you can, or play a special card instead. If you can’t follow, play anything, including a black trump card.',
				'The winner takes the trick and leads the next one. Play until every card is played.',
			],
		},
		{
			id: 'winning-a-trick',
			title: 'Who wins a trick',
			table: {
				columns: ['Card', 'What it does'],
				rows: [
					['Escape', 'Loses to everything. Play it to dodge a trick.'],
					['Suit cards', 'Highest of the suit led wins, unless a black card is played.'],
					['Black (Jolly Roger)', 'Trump: beats every colored suit card.'],
					['Pirate', 'Beats every numbered card. The first pirate played wins a tie.'],
					['Tigress', 'Choose when you play it: a pirate, or an escape.'],
					['Skull King', 'Beats every pirate and numbered card.'],
					[
						'Mermaid',
						'Beats numbered cards, loses to pirates, and captures the Skull King.',
					],
				],
			},
			notes: [
				'If a pirate, the Skull King and a mermaid are all in one trick, the mermaid wins it.',
				'If only escapes are played, the leader wins the trick.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			table: {
				columns: ['Result', 'Points'],
				rows: [
					['Bid 1 or more, made it exactly', '20 per trick bid'],
					['Bid 1 or more, missed', '−10 per trick off'],
					['Bid zero, took none', '10 × cards dealt this round'],
					['Bid zero, took any', '−10 × cards dealt this round'],
				],
			},
			notes: [
				'Extra tricks never score. Taking more than you bid is a miss, just like less.',
			],
		},
		{
			id: 'bonuses',
			title: 'Bonus points',
			paragraphs: ['You only get bonus points in a round where you made your bid exactly.'],
			table: {
				columns: ['Captured', 'Bonus'],
				rows: [
					['Each yellow, purple or green 14', '10'],
					['The black 14', '20'],
					['Each mermaid, taken with a pirate', '20'],
					['Each pirate, taken with the Skull King', '30'],
					['The Skull King, taken with a mermaid', '40'],
					['Loot alliance (expansion)', '20 each, if both partners make their bids'],
				],
			},
		},
		{
			id: 'expansion',
			title: 'Expansion cards',
			bullets: [
				'Loot: plays like an escape. Whoever wins the trick forms an alliance with the loot player, and if both make their bids, each gets 20.',
				'Kraken: nobody wins the trick. It’s set aside, and the player who would have won leads next.',
				'White Whale: special cards in the trick do nothing, and the highest number wins regardless of suit. If two numbers tie, the first one played wins. If only specials were played, the trick is set aside and whoever played the whale leads next.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: ['After round 10, the highest total wins. A tie is shared.'],
		},
		{
			id: 'rascal',
			title: 'Rascal’s scoring',
			paragraphs: [
				'An official alternative. Each round is worth 10 points per card dealt, whatever you bid. Hit your bid exactly for all of it, be off by one for half, or miss by more for nothing. Bonuses follow the same rule.',
				'With cannonballs, you can bet a closed fist when you bid: 15 points per card dealt if you’re exact, nothing if you’re off at all.',
			],
		},
		{
			id: 'variations',
			title: 'Rulebook variants',
			bullets: [
				'Even Keeled: two rounds each of 2, 4, 6, 8 and 10 cards.',
				'Skip to the Brawl: one round each of 6, 7, 8, 9 and 10 cards.',
				'Swift-n-Salty Skirmish: five rounds of 5 cards.',
				'Broadside Barrage: ten rounds of 10 cards.',
				'Whirlpool: two rounds each of 9, 7, 5, 3 and 1 cards.',
				'Past Your Bedtime: one round of 1 card.',
				'Two players: deal a third hand to Graybeard, a ghost player who plays from the top of his pile and takes tricks too.',
			],
		},
	],
	faq: [
		{
			question: 'Can I play a special card when I could follow suit?',
			answer: 'Yes. Pirates, the Tigress, the Skull King, mermaids and escapes can be played any time, even when you hold the suit led.',
		},
		{
			question: 'What happens if I win more tricks than I bid?',
			answer: 'It’s a miss. You lose 10 for every trick you’re off, and you get no bonus points that round.',
		},
		{
			question: 'Who leads if the Kraken sinks a trick?',
			answer: 'The player who would have won the trick without it.',
		},
		{
			question: 'Does the Tigress count as a pirate for the Skull King bonus?',
			answer: 'Yes, when it was played as a pirate. The Skull King capturing it earns 30 like any pirate.',
		},
	],
	sources: [
		{
			label: 'Grandpa Beck’s Skull King rulebook',
			url: 'https://cdn.shopify.com/s/files/1/0565/3230/4053/files/sk_rulebook_optimized.pdf',
		},
	],
}

export default rules
