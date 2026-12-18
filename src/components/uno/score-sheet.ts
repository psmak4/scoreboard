import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Uno score sheet: every hand with running totals and the card points, first to 500. Print it or save a PDF.',
	intro: 'Whoever goes out scores the cards left in everyone else’s hands. First to 500 wins.',
	columns: { kind: 'players', default: 4, min: 2, max: 8 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Hand',
	rows: 20,
	fields: [{ label: 'Playing to', value: '500' }],
	reminders: [
		'Only the player who goes out scores. Everyone else writes 0.',
		'Number cards count face value.',
		'Skip, Reverse and Draw Two are 20.',
		'Wild and Wild Draw Four are 50.',
	],
}

export default sheet
