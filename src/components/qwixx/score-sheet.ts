import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Qwixx score tally for up to 5 players: crosses and points for each row, penalties and the scoring table.',
	intro: 'At the end, count the crosses in each row (locks included) and write down what each row is worth.',
	columns: { kind: 'players', default: 5, min: 2, max: 5 },
	perPlayer: ['✕', 'Pts'],
	rowHeading: 'Row',
	rows: [
		{ label: 'Red', hint: '2 → 12' },
		{ label: 'Yellow', hint: '2 → 12' },
		{ label: 'Green', hint: '12 → 2' },
		{ label: 'Blue', hint: '12 → 2' },
		{ label: 'Penalties', hint: '−5 each' },
	],
	footer: [{ label: 'Total', hint: 'Rows − penalties', sum: true }],
	reminders: [
		'Cross numbers left to right. Skipped numbers are gone for good.',
		'A row locks once you cross its last number, which needs 5 crosses first. The lock counts as a cross.',
		'Two locked rows or a fourth penalty ends the game. Highest total wins.',
	],
	table: {
		columns: ['Crosses', 'Points'],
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
}

export default sheet
