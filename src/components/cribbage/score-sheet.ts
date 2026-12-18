import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable cribbage score sheet for when the board’s missing: pegging, hand and crib for every deal, to 121.',
	intro: 'No board? Write down each deal’s pegging, hand and crib, and keep a running total to 121.',
	columns: { kind: 'teams', count: 2, label: 'Player or team' },
	perPlayer: ['Peg', 'Hand', 'Crib', 'Total'],
	rowHeading: 'Deal',
	rows: 18,
	footer: [],
	fields: [{ label: 'Playing to', value: '121' }],
	reminders: [
		'Pegging: 15 or 31 is 2, a pair 2, a run 1 per card, a go or last card 1.',
		'The show: fifteens 2 each, pairs 2, runs 1 per card, flush 4 or 5, his nobs 1.',
		'Cut a jack? The dealer scores 2 for his heels. Only the dealer scores the crib.',
		'First to 121 wins on the spot. Short of 91 is a skunk, short of 61 a double skunk.',
	],
}

export default sheet
