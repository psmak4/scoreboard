import type { HowToPlay } from '@/lib/how-to-play'

/** Farkle's full rules, for /farkle/how-to-play. */
const rules: HowToPlay = {
	description:
		'How to play Farkle: rolling six dice, setting aside scorers, banking or pushing your luck, hot dice and scoring to 10,000.',
	intro: 'Farkle is a push-your-luck dice game. Roll six dice, set aside the ones that score, and decide: bank your points or roll again for more. Roll nothing that scores and you Farkle, losing everything from that turn. First to 10,000 sets off a final round.',
	sections: [
		{
			id: 'what-you-need',
			title: 'What you need',
			bullets: ['Two or more players.', 'Six dice, and something to keep score.'],
		},
		{
			id: 'your-turn',
			title: 'Your turn',
			steps: [
				'Roll all six dice.',
				'Set aside at least one scoring die or combination. You can set aside more if you like.',
				'Either bank your points for the turn and pass the dice, or roll the remaining dice to try for more.',
				'Keep going until you bank, or until a roll has nothing that scores. That’s a Farkle: you lose every point from this turn and the dice pass.',
				'Hot dice: if all six dice end up set aside, pick them all up and keep rolling, adding to the same turn.',
			],
		},
		{
			id: 'scoring',
			title: 'Scoring',
			paragraphs: [
				'Combinations only count within a single roll. Two 5s from separate rolls are just two single 5s.',
			],
			table: {
				columns: ['Roll', 'Points'],
				rows: [
					['Single 1', '100'],
					['Single 5', '50'],
					['Three 1s', '300'],
					['Three of a kind (2s to 6s)', '100 × the number'],
					['Four of a kind', '1,000'],
					['Five of a kind', '2,000'],
					['Six of a kind', '3,000'],
					['Straight 1–6', '1,500'],
					['Three pairs', '1,500'],
					['Four of a kind + a pair', '1,500'],
					['Two triplets', '2,500'],
				],
			},
		},
		{
			id: 'getting-on-the-board',
			title: 'Getting on the board',
			paragraphs: [
				'Most tables require 500 points in a single turn before your first bank counts. Until then, keep rolling or Farkle.',
			],
		},
		{
			id: 'winning',
			title: 'Winning',
			paragraphs: [
				'When a player banks enough to reach 10,000, every other player gets one last turn to beat them. Then the highest total wins.',
			],
		},
		{
			id: 'variations',
			title: 'Popular variations',
			paragraphs: [
				'Farkle has as many scoring tables as it has tables. Agree on yours before the first roll.',
			],
			bullets: [
				'Three 1s are worth 1,000 at many tables, instead of the boxed game’s 300.',
				'Four of a kind doubles three of a kind instead of a flat 1,000 (four 4s = 800).',
				'Three Farkles in a row cost 1,000 points.',
				'Some tables play to 5,000, or drop the minimum to get on the board.',
			],
		},
	],
	faq: [
		{
			question: 'Do I have to keep every scoring die?',
			answer: 'No. You only need to set aside one scoring die or combination per roll. Rerolling a lone 5 for a better shot is often smart.',
		},
		{
			question: 'Is Farkle the same as 10,000 or Zilch?',
			answer: 'Yes, more or less. Ten Thousand, Zilch, Greed and Hot Dice are the same game with small differences in scoring.',
		},
		{
			question: 'Can I build on a three of a kind with a later roll?',
			answer: 'No. A fourth 4 in a later roll doesn’t turn three 4s into four of a kind, and on its own a 4 doesn’t score.',
		},
	],
	sources: [
		{
			label: 'Patch Products’ Farkle rules',
			url: 'https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/18%20Farkle%20Instructions.pdf',
		},
		{
			label: 'Dice Game Depot (house rules)',
			url: 'https://www.dicegamedepot.com/farkle-rules/',
		},
	],
}

export default rules
