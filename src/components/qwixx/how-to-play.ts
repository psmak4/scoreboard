import type { HowToPlay } from '@/lib/how-to-play'

/** Qwixx's full rules, for /qwixx/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Qwixx: the white and colored dice, crossing off left to right, locking rows, penalties and scoring.',
	intro: 'Qwixx is a quick roll-and-write dice game. Everyone has a sheet with four colored rows of numbers, and on every roll you can cross some off, always moving left to right. The more numbers you cross in one row, the more that row is worth. The game ends when two rows are locked or someone takes a fourth penalty, and the highest score wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'Two to five players.',
				'Six dice: two white, plus one red, one yellow, one green and one blue.',
				'A score sheet and a pen for everyone.',
			],
		},
		{
			id: 'the-sheet',
			title: 'The score sheet',
			paragraphs: [
				'Each sheet has four rows. Red and yellow run from 2 up to 12. Green and blue run backwards, from 12 down to 2. Every row ends with a lock symbol, and there are four penalty boxes at the bottom.',
			],
		},
		{
			id: 'a-turn',
			title: 'A turn',
			paragraphs: [
				'Players take turns being the active player, who rolls all six dice. Every roll has two steps, in this order.',
			],
			steps: [
				'White dice, for everyone: add up the two white dice. Every player, the active player too, may cross off that number in any one row of their own sheet.',
				'Colored dice, for the active player only: they may also add one white die to one colored die, and cross off that total in the row of the same color.',
				'If the active player crossed off nothing in either step, they cross off a penalty box. Nobody else ever takes a penalty.',
			],
			notes: ['Every cross is optional. Nobody has to use a roll if it doesn’t suit them.'],
		},
		{
			id: 'crossing-off',
			title: 'Crossing off left to right',
			paragraphs: [
				'In every row you cross numbers from left to right. You can skip numbers, but once you skip past one you can never go back for it. So jumping ahead from 2 to 8 in red gives up red 3 to 7 for good.',
			],
		},
		{
			id: 'locking',
			title: 'Locking a row',
			paragraphs: [
				'You can only cross the last number in a row (12 in red and yellow, 2 in green and blue) once you have at least five crosses in that row. When you do, also cross the lock beside it. The lock counts as one more cross.',
				'That row is now locked for everyone: take its colored die out of the game, and nobody can cross anything more in it. If other players cross the same last number from the white dice on that same roll, they can lock the row too.',
			],
		},
		{
			id: 'winning',
			title: 'Ending the game and winning',
			paragraphs: [
				'The game ends right away when a second row is locked, or when any player crosses their fourth penalty box. It can happen that a third row locks on the same roll.',
				'Count the crosses in each row (locks included), look up what each row is worth, add the four rows and take off 5 points per penalty. The highest total wins.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring table',
			paragraphs: ['Each row scores on its own, by how many crosses it has.'],
			table: {
				columns: ['Crosses in a row', 'Points'],
				rows: [
					['1', '1'],
					['2', '3'],
					['3', '6'],
					['4', '10'],
					['5', '15'],
					['6', '21'],
					['7', '28'],
					['8', '36'],
					['9', '45'],
					['10', '55'],
					['11', '66'],
					['12', '78'],
				],
			},
		},
		{
			id: 'strategy',
			title: 'Tips',
			bullets: [
				'Middle numbers like 6, 7 and 8 come up most often, while 2 and 12 are rare. Skipping a few early numbers is fine; skipping many is costly.',
				'Pick one or two rows to push hard. One long row is worth far more than four short ones.',
				'Watch other players’ sheets. Locking a row someone else is building can swing the game.',
				'A penalty costs 5 points, about the same as a short row, so don’t ruin a row just to avoid one.',
			],
		},
	],
	faq: [
		{
			question: 'Can I use the white dice and the colored dice in the same row?',
			answer: 'Yes. As the active player you can cross the white sum in one row and then a white-plus-color number in that same row, as long as the second number is further right than the first.',
		},
		{
			question: 'Do I take a penalty if I pass on someone else’s roll?',
			answer: 'No. Only the active player takes a penalty, and only when they cross nothing at all on their own roll.',
		},
		{
			question: 'Does the lock count toward my score?',
			answer: 'Yes. The lock is one extra cross in that row, so a row with six numbers and the lock scores as seven crosses, 28 points.',
		},
		{
			question: 'What happens if the score is tied?',
			answer: 'The rules don’t break ties, so tied players share the win. Some tables replay, or give it to whoever has fewer penalties.',
		},
	],
	sources: [
		{
			label: 'Official Qwixx rules',
			url: 'https://cdn.shopify.com/s/files/1/0009/5698/9500/files/qwixx-rules-en.pdf',
		},
	],
}

export default rules
