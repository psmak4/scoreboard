import { lazy, type ComponentType } from 'react'
import {
	CardFan,
	CribbageBoardArt,
	GolfFlagCard,
	PhaseTenCards,
	SpadeCards,
} from '@/components/game/icons'
import GameArt from '@/components/round-game/game-art'
import { NertzHeroArt } from '@/components/nertz/hero-art'
import { UnoHeroArt } from '@/components/uno/hero-art'
import { DiceArt } from '@/components/yahtzee/dice-art'
import { ROUND_GAMES, type RoundGameConfig, type RoundGameKey } from '@/lib/round-games'
import { useCribbageStore } from '@/stores/cribbage-store'
import { useGolfStore } from '@/stores/golf-store'
import { useNertzStore } from '@/stores/nertz-store'
import { usePhase10Store } from '@/stores/phase10-store'
import { roundGameStore } from '@/stores/round-game-store'
import { useSpadesStore } from '@/stores/spades-store'
import { useYahtzeeStore } from '@/stores/yahtzee-store'

/**
 * What a game's landing page says about it: the hero banner, the quick rules
 * card and its search and sharing description. A game with this gets the full
 * landing page (see `GameLanding`); Nertz is the first.
 */
export type GameAbout = {
	/** A fun one-liner under the name in the hero banner. */
	tagline: string
	/** Short chips in the hero banner, like "2+ players". */
	facts: string[]
	/** The big illustration in the hero banner and its sharing image. */
	HeroArt: ComponentType<{ className?: string }>
	/** "How scoring works": one line per rule. */
	scoring: string[]
	/** How this app plays it: target, ties, late joiners. */
	houseRules: string[]
	/** For search results and link previews, about 150 characters. */
	description: string
	/** The empty state when nothing is saved yet. */
	empty: { title: string; hint: string }
}

/**
 * Everything the app needs to know about one game. The routes, the Games menu
 * and the home page cards are all built from `GAMES`, so adding a game is one
 * entry here plus its own store and pages.
 */
export type GameEntry = {
	/** Its URL, like "/nertz". Its saved games open at `${path}/${id}`. */
	path: string
	name: string
	/** Its card color on the home page and its swatch in the Games menu. */
	color: string
	/** One line for the home page card. */
	blurb: string
	/** The picture on its home page card. */
	Art: ComponentType<{ className?: string }>
	/** A hook for how many games of it are saved, shown on the home page card. */
	useSavedCount: () => number
	/** The landing page content; games without it show a plain saved-games list. */
	about?: GameAbout
	/** Its saved-games page, given its own entry. Loaded only when someone opens it. */
	List: ComponentType<{ game: GameEntry }>
	/** One saved game's page. Loaded only when someone opens it. */
	Details: ComponentType
}

/** Landing page content for the round games; each one that has it gets the full landing page. */
const ROUND_GAME_ABOUT: Partial<Record<RoundGameKey, GameAbout>> = {
	uno: {
		tagline: 'Match a color, slam a Wild, and don’t forget to call it on your last card.',
		facts: ['2–10 players', 'One deck', 'Race to 500'],
		HeroArt: UnoHeroArt,
		scoring: [
			'Whoever goes out first wins the hand.',
			'They score every card left in the other hands.',
			'Number cards count face value. Skip, Reverse and Draw Two are 20.',
			'Wilds and Wild Draw Fours are 50.',
		],
		houseRules: [
			'Once anyone reaches 500, the highest total wins. Change the target in any game.',
			'Tied for the lead? Deal another hand to break it.',
			'Late arrivals can join mid-game. They start at 0.',
			'Tap any hand to fix a score or delete it.',
		],
		description:
			'Free Uno score keeper. Count up each hand, race to 500, see who’s leading and crown a champ. Works offline, nothing to sign up for.',
		empty: {
			title: 'No cards on the table',
			hint: 'Shuffle up, deal seven each, flip the top card and start the first game.',
		},
	},
}

/** Uno, Rummy, Gin Rummy and Rummikub share one set of screens, set up by their config. */
const roundGame = (config: RoundGameConfig, about?: GameAbout): GameEntry => {
	const useStore = roundGameStore(config)
	return {
		path: config.path,
		name: config.name,
		color: config.color,
		blurb: config.blurb,
		Art: (props) => <GameArt config={config} {...props} />,
		useSavedCount: () => useStore((state) => state.games.size),
		about,
		List: lazy(async () => {
			const { default: RoundGameList } = await import('@/routes/round-game/list')
			return {
				default: ({ game }: { game: GameEntry }) => (
					<RoundGameList config={config} game={game} />
				),
			}
		}),
		Details: lazy(async () => {
			const { default: RoundGameDetails } = await import('@/routes/round-game/details')
			return { default: () => <RoundGameDetails config={config} /> }
		}),
	}
}

export const GAMES: readonly GameEntry[] = [
	{
		path: '/nertz',
		name: 'Nertz',
		color: 'var(--tomato)',
		blurb: 'Fast, frantic solitaire where everyone plays at once. First to 100 wins.',
		Art: CardFan,
		about: {
			tagline: 'Everyone plays at once. Empty your pile and shout “Nertz!”',
			facts: ['2+ players', 'A deck each', 'Race to 100'],
			HeroArt: NertzHeroArt,
			scoring: [
				'+1 for every card you played to the center piles.',
				'−2 for every card still in your Nertz pile.',
				'So one round scores anywhere from −26 to +52.',
			],
			houseRules: [
				'Once anyone reaches 100, the highest total wins. Change the target in any game.',
				'Tied for the lead? Deal another hand to break it.',
				'Late arrivals can join mid-game. They sit out the rounds they missed.',
				'Tap any round to fix a score or delete it.',
			],
			description:
				'Free Nertz score keeper. Score every round, race to 100, see who’s leading and crown a champ. Works offline, nothing to sign up for.',
			empty: {
				title: 'The table’s empty',
				hint: 'Grab a deck for everyone, deal out your Nertz piles, and start the first game.',
			},
		},
		useSavedCount: () => useNertzStore((state) => state.games.size),
		List: lazy(() => import('@/routes/nertz/list')),
		Details: lazy(() => import('@/routes/nertz/details')),
	},
	{
		path: '/phase10',
		name: 'Phase 10',
		color: 'var(--mint)',
		blurb: 'Work through ten phases of sets and runs. First to finish phase 10 wins.',
		Art: PhaseTenCards,
		useSavedCount: () => usePhase10Store((state) => state.games.size),
		List: lazy(() => import('@/routes/phase10/list')),
		Details: lazy(() => import('@/routes/phase10/details')),
	},
	{
		path: '/golf',
		name: 'Golf',
		color: 'var(--sky)',
		blurb: 'Swap and flip to build the lowest hand. Fewest points after the last hole wins.',
		Art: GolfFlagCard,
		useSavedCount: () => useGolfStore((state) => state.games.size),
		List: lazy(() => import('@/routes/golf/list')),
		Details: lazy(() => import('@/routes/golf/details')),
	},
	{
		path: '/yahtzee',
		name: 'Yahtzee',
		color: 'var(--grape)',
		blurb: 'Roll five dice and fill 13 boxes on your card. Highest total wins.',
		Art: DiceArt,
		useSavedCount: () => useYahtzeeStore((state) => state.games.size),
		List: lazy(() => import('@/routes/yahtzee/list')),
		Details: lazy(() => import('@/routes/yahtzee/details')),
	},
	{
		path: '/cribbage',
		name: 'Cribbage',
		color: 'var(--tangerine)',
		blurb: 'Peg your way around the board on fifteens, pairs and runs. First to 121 wins.',
		Art: CribbageBoardArt,
		useSavedCount: () => useCribbageStore((state) => state.games.size),
		List: lazy(() => import('@/routes/cribbage/list')),
		Details: lazy(() => import('@/routes/cribbage/details')),
	},
	{
		path: '/spades',
		name: 'Spades',
		color: 'var(--bubblegum)',
		blurb: 'Two teams bid their tricks and watch out for bags. First to 500 wins.',
		Art: SpadeCards,
		useSavedCount: () => useSpadesStore((state) => state.games.size),
		List: lazy(() => import('@/routes/spades/list')),
		Details: lazy(() => import('@/routes/spades/details')),
	},
	...ROUND_GAMES.map((c) => roundGame(c, ROUND_GAME_ABOUT[c.key])),
]
