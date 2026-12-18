import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Rook score sheet for two teams: the bid, counters taken and a running score every hand.',
	intro: 'Write the bid under the team that won it, then each team’s counters and score. First team to 300 wins.',
	columns: { kind: 'teams', count: 2, label: 'Team' },
	perPlayer: ['Bid', 'Took', 'Score'],
	rowHeading: 'Hand',
	rows: 18,
	footer: [],
	fields: [{ label: 'Playing to', value: '300' }],
	reminders: [
		'Counters: 5s are 5, 10s and 14s are 10, the Rook bird is 20. 120 in every hand.',
		'Bids start at 70 and go up in 5s. The last trick takes the nest.',
		'Made the bid: each team scores the counters it took.',
		'Set: the bidders lose their bid. The other team still scores its counters.',
	],
}

export default sheet
