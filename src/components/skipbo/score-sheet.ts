import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Skip-Bo score sheet: every hand with running totals and the stockpile scoring, first to 500.',
	intro: 'Whoever empties their stockpile wins the hand. First to 500 wins the game.',
	columns: { kind: 'players', default: 4, min: 2, max: 6 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Hand',
	rows: 20,
	fields: [{ label: 'Playing to', value: '500' }],
	reminders: [
		'The hand’s winner scores 25.',
		'Plus 5 for every card left in the other stockpiles.',
		'Everyone else writes 0.',
		'Rather not count? Just tally hands won, first to 3.',
	],
}

export default sheet
