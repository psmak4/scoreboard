import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Rummikub score sheet: plus and minus scores for every round, with the joker rule. Print it or save a PDF.',
	intro: 'Losers write their rack as a minus, the winner writes it all as a plus. Highest total wins.',
	columns: { kind: 'players', default: 4, min: 2, max: 4 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Round',
	rows: 12,
	fields: [{ label: 'Rounds', value: '4' }],
	reminders: [
		'Whoever goes out scores the total of every other rack.',
		'Everyone else loses what’s left on their own rack.',
		'Tiles count face value; a joker left on your rack costs 30.',
		'Each round’s scores add up to 0.',
	],
}

export default sheet
