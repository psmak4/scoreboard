import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Euchre score sheet for two teams: points every hand, a running total and the scoring rules.',
	intro: 'Write the points each hand and keep a running total. First team to 10 wins.',
	columns: { kind: 'teams', count: 2, label: 'Team' },
	perPlayer: ['Points', 'Total'],
	rowHeading: 'Hand',
	rows: 20,
	footer: [],
	fields: [{ label: 'Playing to', value: '10' }],
	reminders: [
		'Call trump and take 3 or 4 tricks: 1 point.',
		'Take all 5 (a march): 2 points.',
		'Go alone and take all 5: 4 points.',
		'Callers who take fewer than 3 are euchred: 2 points to the other team.',
	],
}

export default sheet
