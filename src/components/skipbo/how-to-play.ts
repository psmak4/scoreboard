import type { HowToPlay } from '@/lib/how-to-play'

/** Skip-Bo's full rules, for /skipbo/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Skip-Bo: your stockpile, building piles from 1 to 12, discard piles, Skip-Bo wilds, teams and scoring to 500.',
	intro: 'Skip-Bo is a sequencing card game where everyone races to empty their own stockpile. Shared building piles in the middle count up from 1 to 12, and Skip-Bo cards are wild. Be the first to play your last stockpile card and you win the hand.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 6 players, alone or as teams.',
				'A Skip-Bo deck: 162 cards, twelve sets of 1 to 12 plus 18 Skip-Bo wild cards.',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Deal each player a stockpile face down: 30 cards for 2 to 4 players, 20 for 5 or 6. Turn the top card of each stockpile face up.',
				'Put the rest face down in the middle as the draw pile.',
				'Leave room in the middle for up to four building piles, and in front of each player for up to four discard piles.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Draw from the draw pile until you have five cards in hand.',
				'Play as many cards as you can onto the building piles, from your hand, the top of your stockpile, or the top of any of your discard piles.',
				'If you play all five cards from your hand, draw five more and keep going.',
				'End your turn by putting one card from your hand onto one of your discard piles.',
			],
		},
		{
			id: 'building-piles',
			title: 'Building piles',
			bullets: [
				'A building pile starts with a 1 (or a Skip-Bo card played as a 1) and goes up in order: 2, 3, 4 and so on, any player can add to any pile.',
				'When a pile reaches 12, set it aside and shuffle it back into the draw pile when that runs low.',
				'A Skip-Bo card can be played as any number.',
				'Your stockpile’s top card can only go onto a building pile, never a discard pile. When you play it, turn the next one face up.',
			],
		},
		{
			id: 'discard-piles',
			title: 'Discard piles',
			bullets: [
				'You can have up to four discard piles. Any card can go on any of them, in any order.',
				'Only the top card of each discard pile can be played.',
				'Stack them carefully: burying a card you’ll need soon is the classic Skip-Bo mistake.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'The first player to empty their stockpile wins the hand. They score 25 points plus 5 for every card left in the other players’ stockpiles.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Keep dealing hands until someone reaches 500 points. For a quick game, just play one hand, or count hands won and play to three.',
			],
		},
		{
			id: 'teams',
			title: 'Playing in teams',
			paragraphs: [
				'With four or six players you can play as partners. You can play from your partner’s stockpile and discard piles as well as your own, but not their hand. Your partner stays quiet unless you ask them to make a play. A team wins when both partners’ stockpiles are empty.',
			],
		},
	],
	faq: [
		{
			question: 'Do I have to play from my stockpile when I can?',
			answer: 'No, it’s up to you, but your stockpile is the only thing that wins the hand, so playing from it is almost always right.',
		},
		{
			question: 'Can I put a Skip-Bo card on a discard pile?',
			answer: 'Yes. A wild saved on your discard pile can be played on a later turn as any number.',
		},
		{
			question: 'Can I play to a building pile without ending my turn?',
			answer: 'Yes. Your turn only ends when you discard, or when you play your last stockpile card and win.',
		},
	],
	sources: [
		{
			label: 'Mattel’s Skip-Bo rules',
			url: 'https://service.mattel.com/instruction_sheets/42050-0920.pdf',
		},
	],
}

export default rules
