import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Euchre score sheets: one game, four games on a page, or tally cards for progressive Euchre. Print or save PDF.',
	intro: 'Write the points each hand and keep a running total. First team to 10 wins.',
	columns: { kind: 'teams', count: 2, label: 'Team' },
	perPlayer: ['Points', 'Total'],
	rowHeading: 'Hand',
	rows: 20,
	footer: [],
	sheetName: 'One game',
	fields: [{ label: 'Playing to', value: '10' }],
	reminders: [
		'Call trump and take 3 or 4 tricks: 1 point.',
		'Take all 5 (a march): 2 points.',
		'Go alone and take all 5: 4 points.',
		'Callers who take fewer than 3 are euchred: 2 points to the other team.',
	],
	cards: [
		{
			name: 'Four games',
			hint: 'Four games to 10 on one page, for a whole evening with the same table.',
			title: 'Euchre',
			fields: ['Game', 'Date'],
			rowHeading: 'Hand',
			rows: 14,
			groups: [
				{ label: 'Team 1', columns: ['Points', 'Total'] },
				{ label: 'Team 2', columns: ['Points', 'Total'] },
			],
			totals: ['Winner'],
			reminder: '3 or 4 tricks 1 · march 2 · loner 4 · euchre 2',
		},
		{
			name: 'Tally cards',
			hint: 'Four cards to cut apart, one per player, for progressive Euchre with changing partners.',
			title: 'Euchre tally',
			fields: ['Name'],
			rowHeading: 'Round',
			rows: 10,
			groups: [{ columns: ['Partner', 'Points', 'Loners', 'Total'] }],
			totals: ['Loners', 'Final total'],
			reminder: '3 or 4 tricks 1 · march 2 · loner 4 · euchre 2',
		},
	],
	guide: {
		sections: [
			{
				id: 'which-sheet',
				title: 'Which Euchre score sheet to print',
				bullets: [
					'One game: a full page with big boxes and room for 20 hands. A game to 10 can’t last longer than 19.',
					'Four games: four small score cards on one page, with room for 14 hands each. Best for an evening with the same partners.',
					'Tally cards: four cards to cut apart, one for each player. Best for a party or tournament where partners change every round.',
				],
			},
			{
				id: 'fill-it-in',
				title: 'How to fill in the score sheet',
				steps: [
					'Write a team name, or both partners’ names, at the top of each column.',
					'After each hand, write what the scoring team earned under Points. Only one team scores on a hand.',
					'Add it to that team’s running total.',
					'The first team to reach 10 wins.',
				],
			},
			{
				id: 'progressive',
				title: 'Using tally cards for progressive Euchre',
				paragraphs: [
					'In progressive Euchre, everyone plays for themselves and changes partners each round. Groups vary the details, but this is a common way to run it.',
				],
				steps: [
					'Give every player a tally card and seat four people at each table.',
					'Play eight hands in a round, so everyone deals twice. A round doesn’t stop at 10 points.',
					'After the round, each player writes down the points their team made, and any loners they won.',
					'The winning pair moves to the next table. The other pair stays, and everyone changes partners.',
					'After the last round, add up the cards. The highest total wins, and many groups give a prize for the most loners too.',
				],
			},
		],
		faq: [
			{
				question: 'How do I save the score sheet as a PDF?',
				answer: 'Pick a layout and tap “Print or save PDF”. In the print window, choose “Save as PDF” as the printer. It fits Letter or A4 paper.',
			},
			{
				question: 'How many hands are in a game of Euchre?',
				answer: 'At least one point is scored on every hand played, so a game to 10 takes at most 19 hands. Marches, loners and euchres make most games shorter.',
			},
			{
				question: 'How many tally cards do I need?',
				answer: 'One for each player. Every page has four, so 16 players need four pages.',
			},
		],
	},
}

export default sheet
