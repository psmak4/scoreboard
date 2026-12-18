import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable blank score sheet for any game: up to 8 players, 20 rounds and running totals. Print it or save a PDF.',
	intro: 'A blank score pad for any game. Name it, pick high or low, and keep a running total.',
	columns: { kind: 'players', default: 6, min: 2, max: 8 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Round',
	rows: 20,
	fields: [{ label: 'Game' }, { label: 'Winner', value: 'High / Low' }],
	reminders: [
		'Write everyone’s points after each round, then add the running total.',
		'Negative scores are fine. Sat a round out? Leave it blank.',
		'Play to a target, a set number of rounds, or until you call it.',
	],
}

export default sheet
