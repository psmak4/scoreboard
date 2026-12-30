import { Link } from 'react-router'
import { CommonQuestions, GuideSection } from '@/components/game/guide-section'
import type { Question, RulesSection } from '@/lib/how-to-play'
import { scoreSheetPath } from '@/lib/score-sheet'

const SECTIONS: RulesSection[] = [
	{
		id: 'keep-score',
		title: 'How to keep score in Euchre',
		paragraphs: [
			'Every hand comes down to two questions: which team called trump, and how many of the five tricks did they take? On this scoreboard, find the team that called and tap the result.',
		],
		table: {
			columns: ['What happened', 'What to tap'],
			rows: [
				['Callers took 3 or 4 tricks', 'Made it: 1 point'],
				['Callers took all 5', 'March: 2 points'],
				['One caller went alone and took all 5', 'Loner march: 4 points'],
				['Callers took 2 or fewer', 'Euchred: 2 points to the other team'],
			],
		},
		notes: ['A lone caller who takes 3 or 4 tricks still scores 1, so tap Made it.'],
	},
	{
		id: 'two-fives',
		title: 'Keeping score with two fives',
		paragraphs: [
			'The traditional Euchre scoreboard is a pair of fives from the cards you took out of the deck. Each team takes two and shows its score by how many pips are uncovered.',
		],
		bullets: [
			'0 points: both cards face down.',
			'1 to 5 points: one five face up, with the other card face down on top, covering the pips you haven’t earned.',
			'6 to 10 points: both face up. One shows all five pips and the other slides out to show the rest.',
		],
		notes: [
			'It works until someone bumps the table. The scoreboard here remembers every hand, so you can check or fix one later.',
		],
	},
]

const FAQ: Question[] = [
	{
		question: 'How many points do you need to win Euchre?',
		answer: 'Usually 10. Some tables play to 5, 7, 11 or 15, and you can set the scoreboard to any of them.',
	},
	{
		question: 'How many points is a loner worth?',
		answer: 'Four, if the player going alone takes all five tricks. Taking three or four is worth 1 point, and taking fewer gives the other team 2.',
	},
	{
		question: 'What if our table scores something differently?',
		answer: 'Change what each result is worth in the table rules, or type in each team’s points for a single hand. That covers extras like 4 points for a defender who goes alone and gets the euchre.',
	},
	{
		question: 'Do I need to download an app?',
		answer: 'No. The scoreboard runs in your phone’s browser, with no account. After your first visit it works offline, and you can add it to your home screen.',
	},
]

/** How to keep score in Euchre, on paper, with cards or here: the bottom of its landing page. */
const KeepScoreGuide = () => (
	<>
		{SECTIONS.map((section) => (
			<GuideSection key={section.id} section={section} color="var(--mint)" />
		))}
		<CommonQuestions faq={FAQ} />
		<p className="text-lg font-bold">
			Rather use paper? Print free{' '}
			<Link
				to={scoreSheetPath('/euchre')}
				className="rounded underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
			>
				Euchre score sheets and tally cards
			</Link>
			.
		</p>
	</>
)

export default KeepScoreGuide
