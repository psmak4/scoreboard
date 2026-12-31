import type { HowToPlay } from '@/lib/how-to-play'

/** Euchre's full rules, for /euchre/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Euchre: the 24-card deck, ordering up trump, the right and left bowers, going alone and scoring to 10.',
	intro: 'Euchre is a fast trick-taking game for two teams of partners, played with just 24 cards. One team calls trump and has to take at least three of the five tricks. The jacks are the strongest cards in the deck, and the first team to 10 points wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Four players in two teams. Partners sit across from each other.',
				'A 24-card deck: the 9, 10, J, Q, K and A of each suit. Take everything else out of a standard deck.',
			],
		},
		{
			id: 'card-ranks',
			title: 'Which cards are strongest',
			paragraphs: [
				'Once trump is chosen, the jack of trump becomes the highest card (the right bower), and the other jack of the same color becomes the second highest (the left bower). The left bower counts as a trump card, not its printed suit.',
			],
			table: {
				columns: ['Trump suit, high to low', 'Other suits, high to low'],
				rows: [
					['Right bower (jack of trump)', 'Ace'],
					['Left bower (other jack, same color)', 'King'],
					['Ace, King, Queen', 'Queen, Jack'],
					['10, 9', '10, 9'],
				],
			},
		},
		{
			id: 'setup',
			title: 'The deal',
			steps: [
				'Pick a dealer. The deal moves left after every hand.',
				'Deal five cards to each player, traditionally in batches of 2 and 3.',
				'Put the four leftover cards (the kitty) in the middle and turn the top one face up.',
			],
		},
		{
			id: 'calling-trump',
			title: 'Calling trump',
			steps: [
				'Starting left of the dealer, each player can “order up” the face-up card, making its suit trump, or pass. If anyone orders it up, the dealer adds the card to their hand and discards one face down.',
				'If all four pass, the card is turned down. Going around again, each player can name any other suit as trump, or pass.',
				'If all four pass again, throw the hand in and the deal moves on.',
				'Whoever chooses trump can say they’re going alone. Their partner sits out the hand.',
			],
		},
		{
			id: 'playing',
			title: 'Playing the tricks',
			bullets: [
				'The player left of the dealer leads the first trick. If their partner is going alone, the player across from the dealer leads instead.',
				'Follow the suit led if you can. Remember the left bower belongs to the trump suit.',
				'If you can’t follow suit, play anything, including trump.',
				'The highest trump wins the trick, otherwise the highest card of the suit led. The winner leads next.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			table: {
				columns: ['Result', 'Points'],
				rows: [
					['Callers take 3 or 4 tricks', '1 to callers'],
					['Callers take all 5 (a march)', '2 to callers'],
					['Lone caller takes all 5', '4 to the caller’s team'],
					['Lone caller takes 3 or 4', '1 to the caller’s team'],
					['Callers take fewer than 3 (euchred)', '2 to the other team'],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The first team to 10 points wins. Many tables keep score with two low cards per team, overlapped so the pips showing match the points. A 6 and a 4 is common, some tables use two 5s, and it varies by region.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Stick the dealer: if everyone passes twice, the dealer has to name trump.',
				'When someone goes alone, some tables have the player on their left lead first.',
				'If you order up your partner’s card, some tables make you play that hand alone.',
				'Defending alone: a defender can also play without their partner and scores 4 for a euchre.',
				'Some tables play to 5, 7 or 11, or add a joker (the “benny”) as the highest trump.',
			],
		},
	],
	faq: [
		{
			question: 'Is the left bower a trump card?',
			answer: 'Yes. If hearts are trump, the jack of diamonds is a heart for the whole hand. You must play it when hearts are led and you have no other hearts, and you can’t play it to follow diamonds.',
		},
		{
			question: 'Can the dealer’s partner order up?',
			answer: 'Yes. Ordering up your partner (the dealer) is common when you have a strong hand in that suit.',
		},
		{
			question: 'What does “euchred” mean?',
			answer: 'The calling team failed to take three tricks. The defenders score 2 points for stopping them.',
		},
	],
	sources: [
		{ label: 'Bicycle', url: 'https://bicyclecards.com/rules/euchre' },
		{ label: 'Pagat', url: 'https://www.pagat.com/euchre/euchre.html' },
	],
}

export default rules
