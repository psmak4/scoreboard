import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Farkle score sheet with the scoring table: every turn’s points and a running total to 10,000.',
	intro: 'Write each turn’s banked points (0 for a Farkle) and keep a running total.',
	columns: { kind: 'players', default: 4, min: 2, max: 8 },
	perPlayer: ['Turn', 'Total'],
	rowHeading: 'Turn',
	rows: 17,
	fields: [{ label: 'Playing to', value: '10,000' }],
	reminders: [
		'Roll nothing that scores and you Farkle: the turn’s points are gone.',
		'Your first bank needs 500 to get on the board.',
		'First to 10,000 sets off the final round: everyone else gets one more turn.',
	],
	table: {
		columns: ['Roll', 'Points'],
		rows: [
			['Single 1', '100'],
			['Single 5', '50'],
			['Three 1s', '300'],
			['Three of a kind', '100 × number'],
			['Four of a kind', '1,000'],
			['Five of a kind', '2,000'],
			['Six of a kind', '3,000'],
			['Straight 1–6', '1,500'],
			['Three pairs', '1,500'],
			['Four of a kind + a pair', '1,500'],
			['Two triplets', '2,500'],
		],
	},
}

export default sheet
