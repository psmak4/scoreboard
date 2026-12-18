import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Skyjo score sheet: every round with running totals and the doubling rule. Print it or save it as a PDF.',
	intro: 'Lowest total wins once anyone reaches 100.',
	columns: { kind: 'players', default: 4, min: 2, max: 8 },
	perPlayer: ['Round', 'Total'],
	rowHeading: 'Round',
	rows: 15,
	fields: [{ label: 'Playing to', value: '100' }],
	reminders: [
		'Add up the cards left in your grid. Minus cards take points off.',
		'Three of a kind in a column? Clear it. It scores 0.',
		'Circle the score of whoever ended the round.',
		'No lowest score on their own? Their score doubles (if above 0).',
	],
}

export default sheet
