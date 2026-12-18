import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Rummy score sheet: every hand with running totals and the card values, first to 100. Print it or save a PDF.',
	intro: 'Whoever goes out scores the cards left in everyone else’s hands. First to 100 wins.',
	columns: { kind: 'players', default: 4, min: 2, max: 6 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Hand',
	rows: 20,
	fields: [{ label: 'Playing to', value: '100' }],
	reminders: [
		'Only the player who goes out scores. Everyone else writes 0.',
		'Face cards count 10, aces 1, everything else its number.',
		'Went rummy (whole hand down in one turn)? Double the hand.',
	],
}

export default sheet
