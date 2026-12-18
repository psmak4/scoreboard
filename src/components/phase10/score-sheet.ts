import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Phase 10 score sheet: points and phase for every hand, plus all ten phases and card values on one page.',
	intro: 'Write each hand’s points and the phase you’re on. Make phase 10 with the fewest points to win.',
	columns: { kind: 'players', default: 4, min: 2, max: 6 },
	perPlayer: ['Points', 'Phase'],
	rowHeading: 'Hand',
	rows: 16,
	reminders: [
		'Make your phase to move on to the next one next hand.',
		'Whoever goes out scores 0. Everyone else scores what’s in their hand.',
		'1–9: 5 each. 10–12: 10 each. Skip: 15. Wild: 25.',
		'The game ends with the hand where anyone makes phase 10. Fewest points among them wins.',
	],
	table: {
		columns: ['Phase', 'Make'],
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
}

export default sheet
