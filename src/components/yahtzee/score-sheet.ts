import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Yahtzee score card for up to 6 players: every box, the upper bonus and Yahtzee bonuses. Print or save a PDF.',
	intro: 'Each turn, fill one box or scratch one for 0. The highest grand total wins.',
	columns: { kind: 'players', default: 6, min: 1, max: 6 },
	rowHeading: 'Box',
	rows: [
		{ label: 'Ones', hint: 'Add the 1s' },
		{ label: 'Twos', hint: 'Add the 2s' },
		{ label: 'Threes', hint: 'Add the 3s' },
		{ label: 'Fours', hint: 'Add the 4s' },
		{ label: 'Fives', hint: 'Add the 5s' },
		{ label: 'Sixes', hint: 'Add the 6s' },
		{ label: 'Upper total', sum: true },
		{ label: 'Bonus', hint: '35 at 63+', sum: true },
		{ label: 'Upper + bonus', sum: true },
		{ label: '3 of a kind', hint: 'Add all dice' },
		{ label: '4 of a kind', hint: 'Add all dice' },
		{ label: 'Full house', hint: '25' },
		{ label: 'Sm. straight', hint: '30' },
		{ label: 'Lg. straight', hint: '40' },
		{ label: 'Yahtzee', hint: '50' },
		{ label: 'Chance', hint: 'Add all dice' },
		{ label: 'Yahtzee bonus', hint: '100 each' },
		{ label: 'Lower total', sum: true },
	],
	footer: [{ label: 'Grand total', hint: 'Upper + lower', sum: true }],
	reminders: [
		'Ones to Sixes: add up only the dice showing that number.',
		'Upper boxes totaling 63 or more earn a 35-point bonus.',
		'Small straight is 4 in a row, large straight 5 in a row.',
		'Each extra Yahtzee after a 50 in the box is worth +100.',
	],
}

export default sheet
