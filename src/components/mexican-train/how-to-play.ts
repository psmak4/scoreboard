import type { HowToPlay } from '@/lib/how-to-play'

/** Mexican Train's full rules, for /mexican-train/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Mexican Train dominoes: the hub, your own train, the Mexican train, markers, doubles and counting pips.',
	intro: 'Mexican Train is a dominoes game where everyone builds a line of matching tiles, their train, out from a center hub, plus one shared train anyone can use. Get rid of all your dominoes to end the round. Over 13 rounds, from double-12 down to double-blank, the fewest pips wins.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: [
				'2 to 8 players.',
				'A double-12 set of dominoes (91 tiles), a center hub, and a marker for each player plus one for the Mexican train. Coins work fine as markers.',
			],
		},
		{
			id: 'setup',
			title: 'Setup',
			steps: [
				'Put the double-12 in the hub. Each round uses the next double down: double-11 in round 2, all the way to double-blank in round 13.',
				'Shuffle the rest face down. Everyone draws a hand: 15 tiles each for 2 to 4 players, 12 for 5 or 6, and 10 for 7 or 8.',
				'The rest are the boneyard to draw from.',
			],
		},
		{
			id: 'the-trains',
			title: 'The trains',
			bullets: [
				'Your train starts at the hub in front of you. Each tile has to match the open end of the one before it.',
				'The Mexican train is a shared train that anyone can start and play on, from any spot on the hub.',
				'Only you can play on your train, unless it has your marker on it.',
			],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Play one domino: on your own train, on the Mexican train, or on any train with a marker.',
				'Can’t play? Draw one from the boneyard. If it fits, play it right away.',
				'Still can’t play? Pass and put your marker on your train. Now anyone can play on it, until you play on it yourself and take the marker off.',
			],
			paragraphs: [
				'Many tables let everyone play as many tiles as they can on their own train on their very first turn of a round.',
			],
		},
		{
			id: 'doubles',
			title: 'Doubles',
			paragraphs: [
				'When you play a double, set it sideways and play one more tile, on the double or on any other train you’re allowed to use. If you can’t, draw; if you still can’t, put your marker on your train.',
				'If your turn ends with a double left uncovered, the next player has to cover it before anything else can be played, even if it’s on someone else’s train. If they can’t, they draw, then mark their own train and pass the job along.',
			],
		},
		{
			id: 'ending-a-round',
			title: 'Ending a round',
			paragraphs: [
				'The round ends when someone plays their last domino. If the boneyard is empty and nobody can play, the round is blocked and ends there.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Everyone adds up the pips (dots) on the dominoes left in their hand. Going out scores 0. A double-blank counts 0, though some tables make it 50.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'After the double-blank round, the player with the lowest total wins. For a shorter game, stop after any number of rounds.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			bullets: [
				'Smaller sets: a double-9 set plays 10 rounds, a double-6 set 7.',
				'Call out “one tile left” by tapping it on the table. Forget, and some tables make you draw two.',
				'Some tables make you cover your own double before you can play anywhere else. Others don’t make anyone cover it.',
			],
		},
	],
	faq: [
		{
			question: 'Can I play on the Mexican train before starting my own?',
			answer: 'It depends on the table. Some rules let you, and others only open the Mexican train after everyone’s first turn, so agree before the round.',
		},
		{
			question: 'What if I can’t cover a double someone else played?',
			answer: 'Draw one. If it doesn’t fit, put your marker on your train and pass. The next player has to try.',
		},
		{
			question: 'Do I count the dominoes or the dots?',
			answer: 'The dots. A 6-5 in your hand costs 11 points.',
		},
	],
	sources: [
		{ label: 'Pagat', url: 'https://www.pagat.com/domino/train.html' },
		{
			label: 'Masters of Games',
			url: 'https://www.mastersofgames.com/rules/mexican-train-dominoes-rules.htm',
		},
		{
			label: 'Puremco',
			url: 'https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/41%20Mexican%20Train%20Instructions.pdf',
		},
	],
}

export default rules
