import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Nertz score sheet: a round-by-round grid with running totals and the scoring rules. Print it or save a PDF.',
	intro: 'Score each round, keep a running total, and the highest total wins once anyone reaches the target.',
	columns: { kind: 'players', default: 6, min: 2, max: 8 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Round',
	rows: 20,
	fields: [{ label: 'Playing to', value: '100' }],
	reminders: [
		'+1 for every card you played to the center piles.',
		'−2 for every card still in your Nertz pile.',
		'One round scores −26 to +52.',
		'Once anyone reaches the target, the highest total wins. Tied? Play another round.',
	],
}

export default sheet
