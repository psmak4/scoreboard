import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Spades score sheet: bids, tricks, bags and score for two teams, with the nil and bag rules.',
	intro: 'Write each team’s bid before the hand and its tricks after. First team to the target wins.',
	columns: { kind: 'teams', count: 2, label: 'Team' },
	perPlayer: ['Bid', 'Took', 'Bags', 'Score'],
	rowHeading: 'Hand',
	rows: 18,
	footer: [],
	fields: [{ label: 'Playing to', value: '500' }],
	reminders: [
		'Make your bid: 10 per trick bid, +1 for each extra trick (a bag).',
		'Set (fewer than you bid): lose 10 per trick bid.',
		'Every 10 bags costs 100 points.',
		'Nil: +100 if you take no tricks, −100 if you take any. Blind nil doubles it.',
	],
}

export default sheet
