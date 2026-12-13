import { lazy, type ComponentType } from 'react'
import {
	CardFan,
	CribbageBoardArt,
	GolfFlagCard,
	PhaseTenCards,
	SpadeCards,
} from '@/components/game/icons'
import GameArt from '@/components/round-game/game-art'
import { DiceArt } from '@/components/yahtzee/dice-art'
import { ROUND_GAMES, type RoundGameConfig } from '@/lib/round-games'
import { useCribbageStore } from '@/stores/cribbage-store'
import { useGolfStore } from '@/stores/golf-store'
import { useNertzStore } from '@/stores/nertz-store'
import { usePhase10Store } from '@/stores/phase10-store'
import { roundGameStore } from '@/stores/round-game-store'
import { useSpadesStore } from '@/stores/spades-store'
import { useYahtzeeStore } from '@/stores/yahtzee-store'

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
	/** Its saved-games page. Loaded only when someone opens it. */
	List: ComponentType
	/** One saved game's page. Loaded only when someone opens it. */
	Details: ComponentType
}

/** Uno, Rummy, Gin Rummy and Rummikub share one set of screens, set up by their config. */
const roundGame = (config: RoundGameConfig): GameEntry => {
	const useStore = roundGameStore(config)
	return {
		path: config.path,
		name: config.name,
		color: config.color,
		blurb: config.blurb,
		Art: (props) => <GameArt config={config} {...props} />,
		useSavedCount: () => useStore((state) => state.games.size),
		List: lazy(async () => {
			const { default: RoundGameList } = await import('@/routes/round-game/list')
			return { default: () => <RoundGameList config={config} /> }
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
	...ROUND_GAMES.map(roundGame),
]
