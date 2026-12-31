import type { HowToPlay } from '@/lib/how-to-play'

/** Uno's full rules, for /uno/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Uno: matching colors and numbers, every action card, calling Uno, challenging a Draw Four and scoring to 500.',
	intro: 'Uno is the matching card game everyone knows, with rules that every family plays a little differently. Match the top card by color, number or symbol, use action cards to mess with the next player, and be the first to empty your hand. Win hands to score points, and first to 500 wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 10 players.',
				'An Uno deck: 108 cards (112 in many newer boxes) in four colors, with numbers 0 to 9, Skip, Reverse and Draw Two cards, plus Wilds and Wild Draw Fours.',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Deal seven cards to each player.',
				'Put the rest face down as the draw pile and turn the top card over to start the discard pile. If it’s a Skip or Draw Two, it hits the first player. A Reverse means the dealer goes first and play moves right. On a Wild, the first player picks the color. A Wild Draw Four goes back in the deck.',
				'The player left of the dealer goes first, and play moves to the left.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Play one card that matches the top of the discard pile by color, number or symbol, or play a Wild.',
				'If you can’t play (or don’t want to), draw one card. If it can be played, you may play it right away. Otherwise your turn ends.',
				'When you play your second-to-last card, call “Uno!” If someone catches you before the next player starts their turn, draw two cards.',
			],
		},
		{
			id: 'action-cards',
			title: 'Action cards',
			table: {
				columns: ['Card', 'What it does'],
				rows: [
					['Skip', 'The next player loses their turn.'],
					['Reverse', 'Play changes direction. With two players it acts like a Skip.'],
					['Draw Two', 'The next player draws two and loses their turn.'],
					['Wild', 'Choose the color to play next.'],
					[
						'Wild Draw Four',
						'Choose the color; the next player draws four and loses their turn.',
					],
				],
			},
			notes: [
				'You can only play a Wild Draw Four when you have no card matching the current color. The next player can challenge you: if you had a match, you draw four instead. If you didn’t, the challenger draws six.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'The first player to get rid of all their cards wins the hand and scores the cards left in everyone else’s hands.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['Number cards', 'Face value'],
					['Skip, Reverse, Draw Two', '20'],
					['Wild, Wild Draw Four', '50'],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The first player to reach 500 points wins the game. For a quick game, the first player to go out simply wins.',
			],
		},
		{
			id: 'variations',
			title: 'Popular house rules',
			paragraphs: ['None of these are official, but plenty of tables swear by them:'],
			bullets: [
				'Stacking: answer a Draw Two with your own Draw Two, passing the growing pile on.',
				'Draw until you can play, instead of drawing just one.',
				'Sevens and zeros: play a 7 to swap hands with someone, or a 0 to pass every hand along.',
				'Jump in: play an exact match of the top card out of turn.',
			],
		},
	],
	faq: [
		{
			question: 'Can you stack Draw Twos in Uno?',
			answer: 'Not in the official rules. The next player draws and loses their turn. Stacking is a popular house rule, so agree before you deal.',
		},
		{
			question: 'Can I end the game on an action card?',
			answer: 'Yes. If your last card is a Draw Two or Wild Draw Four, the next player still draws those cards, and they count when scoring.',
		},
		{
			question: 'Can I play a Wild when I have a card that matches?',
			answer: 'A plain Wild, yes, any time. A Wild Draw Four only when you have nothing matching the color, or you risk a challenge.',
		},
	],
	sources: [
		{
			label: 'Mattel’s Uno rules',
			url: 'https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/Uno%20Instructions.pdf',
		},
	],
}

export default rules
