import type { HowToPlay } from '@/lib/how-to-play'

/** Yahtzee's full rules, for /yahtzee/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Yahtzee: three rolls a turn, all 13 boxes explained, the 35-point bonus, Yahtzee bonuses and joker rules.',
	intro: 'Yahtzee is a dice game of luck and choices. Each turn you get up to three rolls to make a good combination, then fill one of the 13 boxes on your score card with it. After 13 turns every box is full, and the highest total wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Five six-sided dice and a cup to shake them in.',
				'A score card for each player. Any number can play, even just one.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Roll all five dice.',
				'Set aside any dice you want to keep, and reroll the rest. You can change your mind and reroll dice you kept earlier.',
				'Do that once more if you like, for up to three rolls in all.',
				'Write a score in one empty box. If nothing fits, or nothing is worth it, write 0 in a box. That’s a scratch.',
			],
		},
		{
			id: 'upper-section',
			title: 'The upper section',
			paragraphs: [
				'Ones, Twos, Threes, Fours, Fives and Sixes: score the total of only the dice showing that number. Three 4s in the Fours box scores 12.',
				'If your six upper boxes add up to 63 or more, you get a 35-point bonus. 63 is three of each number, so an extra 6 up here can make up for coming up short on a smaller number.',
			],
		},
		{
			id: 'lower-section',
			title: 'The lower section',
			table: {
				columns: ['Box', 'Score'],
				rows: [
					['3 of a kind (three dice alike)', 'Total of all five dice'],
					['4 of a kind (four dice alike)', 'Total of all five dice'],
					['Full house (three of one, two of another)', '25'],
					['Small straight (four in a row)', '30'],
					['Large straight (five in a row)', '40'],
					['Yahtzee (all five alike)', '50'],
					['Chance (anything)', 'Total of all five dice'],
				],
			},
		},
		{
			id: 'yahtzee-bonus',
			title: 'Yahtzee bonuses and jokers',
			paragraphs: [
				'Roll another Yahtzee after scoring 50 in the Yahtzee box and you get a 100-point bonus. If you scratched your Yahtzee box with a 0, there’s no bonus.',
				'You still have to fill a box with that roll, using the joker rules:',
			],
			steps: [
				'If the matching upper box (Fives for five 5s) is empty, you must score it there.',
				'If that’s full, score it in any empty lower box. Full house and the straights score their full value.',
				'If the lower section is full too, scratch any empty upper box.',
			],
			notes: [
				'Hasbro’s newer short rules fill 3 or 4 of a kind first, before the other lower boxes. Pick one version before you play.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Once every player has filled all 13 boxes, add up the upper section with its bonus, the lower section and any Yahtzee bonuses. The highest grand total wins.',
			],
		},
		{
			id: 'tips',
			title: 'Tips',
			bullets: [
				'Chasing the 35-point bonus early pays off: aim for three or more of each number up top.',
				'Keep Chance for a bad roll late in the game.',
				'Scratch Ones or the Yahtzee box when you need to throw away a turn, not a big box like the large straight.',
			],
		},
	],
	faq: [
		{
			question: 'Does a Yahtzee count as a full house?',
			answer: 'Only under the joker rules, when the matching upper box is already filled. Then it scores the full 25.',
		},
		{
			question: 'Do I have to use all three rolls?',
			answer: 'No. You can stop after the first or second roll and score what you have.',
		},
		{
			question: 'What counts as a straight?',
			answer: 'A large straight is 1-2-3-4-5 or 2-3-4-5-6. A small straight is any four in a row, like 3-4-5-6, and the fifth die can be anything.',
		},
	],
	sources: [
		{
			label: 'Hasbro’s Yahtzee rules',
			url: 'https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/Yahtzee%20Instructions.pdf',
		},
		{
			label: 'The Yahtzee Manifesto (joker rules)',
			url: 'https://www.yahtzeemanifesto.com/yahtzee-rules.php',
		},
	],
}

export default rules
