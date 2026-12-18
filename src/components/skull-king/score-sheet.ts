import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Skull King score sheet: bids, tricks won and totals for all 10 rounds, plus the bonuses. Print or save a PDF.',
	intro: 'One card more each round. Bid, play, then score: exact bids only. Highest total after round 10 wins.',
	columns: { kind: 'players', default: 4, min: 2, max: 5 },
	perPlayer: ['Bid', 'Won', 'Total'],
	rowHeading: 'Round',
	rows: Array.from({ length: 10 }, (_, i) => ({
		label: String(i + 1),
		hint: `${i + 1} ${i === 0 ? 'card' : 'cards'}`,
	})),
	reminders: [
		'Exact bid: 20 a trick. Missed: −10 for each trick off.',
		'Zero bid made: 10 × cards dealt. Missed: −10 × cards dealt.',
		'Exact bids add bonuses: 14s 10 (black 14 is 20), mermaid taken by a pirate 20.',
		'Pirate taken by the Skull King 30, Skull King taken by a mermaid 40.',
	],
}

export default sheet
