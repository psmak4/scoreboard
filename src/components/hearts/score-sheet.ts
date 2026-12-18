import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Hearts score sheet: points every hand with running totals and the moon rule. Print it or save it as a PDF.',
	intro: 'Points are bad. Once anyone reaches the target, the lowest total wins.',
	columns: { kind: 'players', default: 4, min: 3, max: 6 },
	perPlayer: ['Points', 'Total'],
	rowHeading: 'Hand',
	rows: 20,
	fields: [{ label: 'Playing to', value: '100' }],
	reminders: [
		'Each heart is 1 point. The queen of spades is 13.',
		'Every hand adds up to 26.',
		'Shoot the moon (every heart and the queen) and everyone else takes 26.',
		'Pass left, right, across, then hold, and start over.',
	],
}

export default sheet
