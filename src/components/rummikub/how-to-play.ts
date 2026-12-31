import type { HowToPlay } from '@/lib/how-to-play'

/** Rummikub's full rules, for /rummikub/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Rummikub: groups and runs, the 30-point first meld, rearranging the table, jokers and scoring each round.',
	intro: 'Rummikub is rummy played with numbered tiles instead of cards. Lay down runs and groups, then rearrange everything on the table to fit your own tiles in. The first player to empty their rack wins the round and collects points from everyone else.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 4 players.',
				'A Rummikub set: 106 tiles, two of each number 1 to 13 in four colors, plus two jokers, and a rack for each player.',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Turn every tile face down and mix them up. This is the pool.',
				'Each player draws one tile; the highest number goes first.',
				'Put those back, and everyone draws 14 tiles onto their rack.',
			],
		},
		{
			id: 'sets',
			title: 'Groups and runs',
			bullets: [
				'A group is three or four tiles of the same number, all different colors: red 8, blue 8, black 8.',
				'A run is three or more numbers in a row in one color: orange 3, 4, 5, 6. A 1 can’t follow a 13.',
				'A joker can stand in for any tile.',
			],
		},
		{
			id: 'first-meld',
			title: 'Your first meld',
			paragraphs: [
				'Before you can play anything else, you need an opening play of one or more sets from your own rack worth at least 30 points in total, counting each tile’s number. You can’t use tiles already on the table for it.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			bullets: [
				'Play one or more tiles from your rack onto the table, either as new sets or added to sets already there.',
				'Once you’ve made your first meld, you can rearrange the table however you like: split runs, move tiles between sets, swap out tiles. Every set has to be valid when your turn ends, and you must have played at least one tile from your rack.',
				'Can’t play, or don’t want to? Draw one tile from the pool and your turn ends.',
				'To take a joker from the table, replace it with the tile it stands for and use it in a new set that same turn, along with at least one tile from your rack. You can’t do this until you’ve made your first meld.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring a round',
			paragraphs: [
				'The first player to play every tile on their rack calls “Rummikub!” and wins the round. Everyone else adds up the tiles left on their own rack and loses that many points; the winner scores the total of all those losses.',
			],
			table: {
				columns: ['Tile left on your rack', 'Points'],
				rows: [
					['Number tiles', 'Face value'],
					['Joker', '30'],
				],
			},
		},
		{
			id: 'pool-out',
			title: 'If the pool runs out',
			paragraphs: [
				'If the pool is empty and nobody can play, the round ends. The player with the lowest rack total wins, and scores the difference between their rack and each other player’s.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'Officially, you play as many rounds as there are players, and whoever wins the most rounds wins the game. If that’s a tie, the higher score wins. Many tables skip the counting and give it to the highest total score, which is how our score keeper does it.',
			],
		},
	],
	faq: [
		{
			question: 'Can I use tiles from the table for my first 30 points?',
			answer: 'No. The first meld has to come entirely from your rack. After that, the table is fair game.',
		},
		{
			question: 'What if I can’t put the table back together?',
			answer: 'Return the tiles you moved to where they were, take back the tiles you played, and draw three tiles as a penalty. The official rules give you one minute a turn.',
		},
		{
			question: 'Can a group have two tiles of the same color?',
			answer: 'No. Every tile in a group has to be a different color, so a group is at most four tiles.',
		},
	],
	sources: [
		{
			label: 'Official Rummikub rules',
			url: 'https://rummikub.com/wp-content/uploads/2019/12/2600-English.pdf',
		},
		{ label: 'Pagat', url: 'https://www.pagat.com/rummy/rummikub.html' },
	],
}

export default rules
