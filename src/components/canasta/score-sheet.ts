import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Canasta score sheet: bonuses, card points and running totals for two sides, with the opening meld table.',
	intro: 'Add each side’s bonuses and card points every hand. First side to 5,000 wins.',
	columns: { kind: 'teams', count: 2, label: 'Side' },
	perPlayer: ['Bonuses', 'Cards', 'Total'],
	rowHeading: 'Hand',
	rows: 16,
	footer: [],
	fields: [{ label: 'Playing to', value: '5,000' }],
	reminders: [
		'Natural canasta 500, mixed 300. Going out 100, concealed 200.',
		'Red threes 100 each, 800 for all four. Never melded? They count against you.',
		'Cards: jokers 50, 2s and aces 20, K–8 10, 7–4 and black 3s 5.',
		'Card points are what you melded minus what’s left in your hand.',
	],
	table: {
		columns: ['Your score', 'Opening meld'],
		rows: [
			['Below 0', '15'],
			['0 to 1,495', '50'],
			['1,500 to 2,995', '90'],
			['3,000 or more', '120'],
		],
	},
}

export default sheet
