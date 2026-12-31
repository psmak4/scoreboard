import type { HowToPlay } from '@/lib/how-to-play'

/** Phase 10's full rules, for /phase10/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Phase 10: all ten phases, how a turn works, Wilds and Skips, hitting, and how hands are scored.',
	intro: 'Phase 10 is a rummy-style race through ten phases of sets and runs. Make your phase each hand to move on to the next one. The first player to finish phase 10 wins, and if more than one gets there in the same hand, the fewest points wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 6 players.',
				'A Phase 10 deck: 108 cards with two of each number 1 to 12 in four colors, 8 Wilds and 4 Skips.',
				'Something to keep score, since every hand’s points add up.',
			],
		},
		{
			id: 'the-phases',
			title: 'The ten phases',
			paragraphs: [
				'A set is cards of the same number, any colors. A run is numbers in order, any colors. Everyone works on their own phase, so players can be on different phases at once.',
			],
			table: {
				columns: ['Phase', 'What you need'],
				rows: [
					['1', '2 sets of 3'],
					['2', '1 set of 3 + 1 run of 4'],
					['3', '1 set of 4 + 1 run of 4'],
					['4', '1 run of 7'],
					['5', '1 run of 8'],
					['6', '1 run of 9'],
					['7', '2 sets of 4'],
					['8', '7 cards of one color'],
					['9', '1 set of 5 + 1 set of 2'],
					['10', '1 set of 5 + 1 set of 3'],
				],
			},
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Pick a dealer. The deal moves left after every hand.',
				'Deal 10 cards face down to each player.',
				'Put the rest face down as the draw pile and turn the top card up to start the discard pile.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Draw one card, from the top of the draw pile or the discard pile.',
				'If you can make your whole phase, lay it face up in front of you. You can only lay it down all at once, never a part.',
				'Once your phase is down, you can “hit”: play cards from your hand onto any phase already on the table, yours or anyone’s, if they fit its sets or runs.',
				'Finish by discarding one card.',
			],
		},
		{
			id: 'wilds-skips',
			title: 'Wilds and Skips',
			bullets: [
				'A Wild can stand in for any number or color in a set, run or color phase. Use as many as you like, as long as the phase has at least one number card. Once played, a Wild can’t be swapped out.',
				'Discard a Skip to make any player of your choice lose their next turn. A Skip can’t be picked up from the discard pile or used in a phase.',
				'You can’t pile on: once a player is skipped, they have to get a normal turn before anyone skips them again.',
				'If the first card turned up for the discard pile is a Skip, the first player is skipped.',
			],
		},
		{
			id: 'ending-a-hand',
			title: 'Ending a hand',
			paragraphs: [
				'The hand ends the moment someone goes out by getting rid of all their cards, by laying them down, hitting, or with their final discard. Everyone who completed their phase this hand moves on to the next phase. Anyone who didn’t stays on the same one next hand.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Whoever went out scores 0. Everyone else adds up the cards left in their hand. Points are bad.',
			],
			table: {
				columns: ['Card', 'Points'],
				rows: [
					['1 to 9', '5 each'],
					['10, 11, 12', '10 each'],
					['Skip', '15 each'],
					['Wild', '25 each'],
				],
			},
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'The game ends with the hand where at least one player completes phase 10. Of the players who did, the one with the fewest total points wins. If they’re tied on points, they replay phase 10 and the first one out wins.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Ten rounds: everyone moves up a phase every hand, made or not, and the lowest total wins. This one is in Mattel’s rules.',
				'Even or odd phases only, for a game half as long.',
				'Pick your phase: complete all ten in any order you like, tracking them on paper.',
				'No hitting on other players’ phases, only your own.',
			],
		},
	],
	faq: [
		{
			question: 'Can I lay down more than my phase?',
			answer: 'Not as part of the phase. Lay down exactly what the phase asks, then hit with extra cards on the same turn or later turns.',
		},
		{
			question: 'Can I hit before my own phase is down?',
			answer: 'No. You can only play cards onto the table after you’ve laid down your own phase, though that can be earlier in the same turn.',
		},
		{
			question: 'What if I don’t make my phase?',
			answer: 'You stay on that phase next hand and score whatever is left in your hand. Falling behind is common; the points decide close games.',
		},
	],
	sources: [
		{
			label: 'Mattel’s Phase 10 rules',
			url: 'https://service.mattel.com//instruction_sheets/GKD74-Eng.pdf',
		},
		{
			label: 'Mattel’s 40th anniversary rules',
			url: 'https://service.mattel.com//instruction_sheets/HHR41-Eng.pdf',
		},
	],
}

export default rules
