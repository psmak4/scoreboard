import type { ScoreSheet } from '@/lib/score-sheet'

const ROUNDS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

const sheet: ScoreSheet = {
	description:
		'Free printable Five Crowns score sheet: all 11 rounds with the wild card for each, plus card values. Print or save a PDF.',
	intro: 'Eleven rounds, one more card each time. After the kings, the lowest total wins.',
	columns: { kind: 'players', default: 6, min: 2, max: 7 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Wild',
	rows: ROUNDS.map((rank, i) => ({ label: `${rank}s`, hint: `${i + 3} cards` })),
	reminders: [
		'Go out by laying your whole hand in books and runs. You score 0.',
		'Everyone else gets one more turn, then adds up what’s left.',
		'Number cards face value, J 11, Q 12, K 13.',
		'Wilds left in your hand are 20, jokers 50.',
	],
}

export default sheet
