import { lazy, type ComponentType } from 'react'
import {
	CardFan,
	CribbageBoardArt,
	GolfFlagCard,
	HeartsCards,
	PhaseTenCards,
	SpadeCards,
} from '@/components/game/icons'
import { GIN_ABOUT } from '@/components/gin/about'
import GameArt from '@/components/round-game/game-art'
import { FARKLE_ABOUT } from '@/components/farkle/about'
import { SKYJO_ABOUT } from '@/components/skyjo/about'
import { SkyjoCardArt } from '@/components/skyjo/hero-art'
import { FarkleArt } from '@/components/farkle/hero-art'
import { QWIXX_ABOUT } from '@/components/qwixx/about'
import { QwixxArt } from '@/components/qwixx/hero-art'
import { CanastaBasketArt, CanastaHeroArt } from '@/components/canasta/hero-art'
import { CribbageHeroArt } from '@/components/cribbage/hero-art'
import { EuchreArt, EuchreHeroArt } from '@/components/euchre/hero-art'
import { RookArt, RookHeroArt } from '@/components/rook/hero-art'
import { GolfHeroArt } from '@/components/golf/hero-art'
import { HeartsHeroArt } from '@/components/hearts/hero-art'
import { SpadesHeroArt } from '@/components/spades/hero-art'
import { MexicanTrainHeroArt } from '@/components/mexican-train/hero-art'
import { DominoesArt } from '@/components/mexican-train/game-art'
import { NertzHeroArt } from '@/components/nertz/hero-art'
import { Phase10HeroArt } from '@/components/phase10/hero-art'
import { RUMMIKUB_ABOUT } from '@/components/rummikub/about'
import { RUMMY_ABOUT } from '@/components/rummy/about'
import { SKIPBO_ABOUT } from '@/components/skipbo/about'
import { SKULL_KING_ABOUT } from '@/components/skull-king/about'
import { SkullKingCardArt } from '@/components/skull-king/hero-art'
import { UNO_ABOUT } from '@/components/uno/about'
import { FiveCrownsCardArt, FiveCrownsHeroArt } from '@/components/five-crowns/hero-art'
import { DiceArt } from '@/components/yahtzee/dice-art'
import { WILD_CARD_ABOUT } from '@/components/wild-card/about'
import { WildCardArt } from '@/components/wild-card/hero-art'
import { YahtzeeHeroArt } from '@/components/yahtzee/hero-art'
import { savedGames, type SavedGames } from '@/lib/saved-games'
import type { GameSeats } from '@/lib/seats'
import type { HowToPlay } from '@/lib/how-to-play'
import type { ScoreSheet } from '@/lib/score-sheet'
import { ROUND_GAMES, type RoundGameConfig, type RoundGameKey } from '@/lib/round-games'
import { summarizeGame as summarizeCanasta, useCanastaStore } from '@/stores/canasta-store'
import { summarizeGame as summarizeCribbage, useCribbageStore } from '@/stores/cribbage-store'
import { summarizeGame as summarizeFarkle, useFarkleStore } from '@/stores/farkle-store'
import { summarizeGame as summarizeEuchre, useEuchreStore } from '@/stores/euchre-store'
import { summarizeGame as summarizeRook, useRookStore } from '@/stores/rook-store'
import {
	summarizeGame as summarizeFiveCrowns,
	useFiveCrownsStore,
} from '@/stores/five-crowns-store'
import { summarizeGame as summarizeGolf, useGolfStore } from '@/stores/golf-store'
import {
	summarizeGame as summarizeMexicanTrain,
	useMexicanTrainStore,
} from '@/stores/mexican-train-store'
import { summarizeGame as summarizeHearts, useHeartsStore } from '@/stores/hearts-store'
import { summarizeGame as summarizeNertz, useNertzStore } from '@/stores/nertz-store'
import { summarizeGame as summarizePhase10, usePhase10Store } from '@/stores/phase10-store'
import { summarizeGame as summarizeQwixx, useQwixxStore } from '@/stores/qwixx-store'
import { roundGameStore, summarizeGame as summarizeRoundGame } from '@/stores/round-game-store'
import { summarizeGame as summarizeWildCard, useWildCardStore } from '@/stores/wild-card-store'
import { summarizeGame as summarizeSkyjo, useSkyjoStore } from '@/stores/skyjo-store'
import { summarizeGame as summarizeSkullKing, useSkullKingStore } from '@/stores/skull-king-store'
import { summarizeGame as summarizeSpades, useSpadesStore } from '@/stores/spades-store'
import { summarizeGame as summarizeYahtzee, useYahtzeeStore } from '@/stores/yahtzee-store'

/**
 * What a game's landing page says about it: the hero banner, the quick rules
 * card and its search and sharing description. A game with this gets the full
 * landing page (see `GameLanding`); Nertz is the first.
 */
export type GameAbout = {
	/**
	 * The page title's lead, when "<name> Score Keeper" doesn't read right (Wild
	 * Card) or searches use other words too (Phase 10). The site name is added after it.
	 */
	title?: string
	/** Smaller words after the name in the page's main heading, for what people search for. */
	headingSuffix?: string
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

/** Which page a game's List shows: its landing page, or every saved game at /<game>/games. */
export type GameView = 'landing' | 'history'

/** What a game is played with. */
export type GameCategory = 'cards' | 'dice' | 'tiles' | 'other'

/** The categories in menu order, with their names on the filter chips and menu groups. */
export const GAME_CATEGORIES: readonly { id: GameCategory; label: string }[] = [
	{ id: 'cards', label: 'Cards' },
	{ id: 'dice', label: 'Dice' },
	{ id: 'tiles', label: 'Tiles & dominoes' },
	{ id: 'other', label: 'Anything else' },
]

/** What each game's List page is given. */
export type GameListProps = { game: GameEntry; view?: GameView }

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
	/** The localStorage key its saved games live under, for downloading them if a page crashes. */
	storageKey: string
	/** What it's played with, for the home page's filter chips and the Games menu groups. */
	category: GameCategory
	/**
	 * Other names people search for it by, like "dominoes" or "Yatzy". The
	 * home page search matches these as well as the name.
	 */
	aliases: string[]
	/** True when the lowest total wins, so its standings sort low first. */
	lowWins?: boolean
	/** Its saved games, summarized, for the home page's Continue and Recently played rows. */
	saved: SavedGames
	/**
	 * How many players a game seats, when it has rules about it. Starting from
	 * a group checks this; leave it out for "any number".
	 */
	seats?: GameSeats
	/** The landing page content; games without it show a plain saved-games list. */
	about?: GameAbout
	/**
	 * Loads its full rules for /<game>/how-to-play. Every real game has one;
	 * only Wild Card (any game at all) doesn't.
	 */
	howToPlay?: () => Promise<HowToPlay>
	/** The score sheet page title's lead, when searches use other words than "Printable <name> score sheet". */
	scoreSheetTitle?: string
	/** Loads its printable score sheet for /<game>/score-sheet. Every game has one. */
	scoreSheet?: () => Promise<ScoreSheet>
	/**
	 * Its landing page at `path`, and with `view="history"` every saved game at
	 * `${path}/games`. Given its own entry. Loaded only when someone opens it.
	 */
	List: ComponentType<GameListProps>
	/** One saved game's page. Loaded only when someone opens it. */
	Details: ComponentType
}

/** A game's how-to-play guide, from its module's default export. Loaded only when its page opens. */
const guide = async (module: Promise<{ default: HowToPlay }>) => (await module).default

/** A game's printable score sheet, from its module's default export. Loaded only when its page opens. */
const sheetOf = async (module: Promise<{ default: ScoreSheet }>) => (await module).default

/** Landing page content for the round games, by key. A game left out gets the plain list. */
const ROUND_GAME_ABOUT: Partial<Record<RoundGameKey, GameAbout>> = {
	uno: UNO_ABOUT,
	rummy: RUMMY_ABOUT,
	rummikub: RUMMIKUB_ABOUT,
	gin: GIN_ABOUT,
	skipbo: SKIPBO_ABOUT,
}

/** The full how-to-play guides for the round games, by key. */
const ROUND_GAME_HOW_TO_PLAY: Record<RoundGameKey, () => Promise<HowToPlay>> = {
	uno: () => guide(import('@/components/uno/how-to-play')),
	rummy: () => guide(import('@/components/rummy/how-to-play')),
	gin: () => guide(import('@/components/gin/how-to-play')),
	rummikub: () => guide(import('@/components/rummikub/how-to-play')),
	skipbo: () => guide(import('@/components/skipbo/how-to-play')),
}

/** The printable score sheets for the round games, by key. */
const ROUND_GAME_SCORE_SHEET: Record<RoundGameKey, () => Promise<ScoreSheet>> = {
	uno: () => sheetOf(import('@/components/uno/score-sheet')),
	rummy: () => sheetOf(import('@/components/rummy/score-sheet')),
	gin: () => sheetOf(import('@/components/gin/score-sheet')),
	rummikub: () => sheetOf(import('@/components/rummikub/score-sheet')),
	skipbo: () => sheetOf(import('@/components/skipbo/score-sheet')),
}

/** Category and search aliases for the round games, by key. */
const ROUND_GAME_FINDING: Record<RoundGameKey, Pick<GameEntry, 'category' | 'aliases'>> = {
	uno: { category: 'cards', aliases: ['Uno Flip'] },
	rummy: { category: 'cards', aliases: ['Rummy 500', '500 Rum', 'Rum'] },
	gin: { category: 'cards', aliases: ['Gin', 'Knock Rummy'] },
	rummikub: { category: 'tiles', aliases: ['Rummy tiles', 'Rummy-O', 'Tile Rummy'] },
	skipbo: { category: 'cards', aliases: ['Skip Bo', 'Spite and Malice'] },
}

/** Uno, Rummy, Gin Rummy, Rummikub and Skip-Bo share one set of screens, set up by their config. */
const roundGame = (config: RoundGameConfig, about?: GameAbout): GameEntry => {
	const useStore = roundGameStore(config)
	return {
		path: config.path,
		name: config.name,
		color: config.color,
		...ROUND_GAME_FINDING[config.key],
		blurb: config.blurb,
		seats: { min: config.minPlayers, max: config.maxPlayers },
		Art: (props) => <GameArt config={config} {...props} />,
		storageKey: useStore.persist.getOptions().name!,
		saved: savedGames(useStore, (game) => summarizeRoundGame(config, game)),
		about,
		howToPlay: ROUND_GAME_HOW_TO_PLAY[config.key],
		scoreSheet: ROUND_GAME_SCORE_SHEET[config.key],
		List: lazy(async () => {
			const { default: RoundGameList } = await import('@/routes/round-game/list')
			return {
				default: (props: GameListProps) => <RoundGameList config={config} {...props} />,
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
		category: 'cards',
		aliases: ['Nerts', 'Pounce', 'Racing Demon'],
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
				'Free Nertz score keeper. Score every round, race to 100 and crown a champ. Works offline, nothing to sign up for.',
			empty: {
				title: 'The table’s empty',
				hint: 'Grab a deck for everyone, deal out your Nertz piles, and start the first game.',
			},
		},
		howToPlay: () => guide(import('@/components/nertz/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/nertz/score-sheet')),
		storageKey: useNertzStore.persist.getOptions().name!,
		saved: savedGames(useNertzStore, summarizeNertz),
		List: lazy(() => import('@/routes/nertz/list')),
		Details: lazy(() => import('@/routes/nertz/details')),
	},
	{
		path: '/phase10',
		category: 'cards',
		aliases: ['Phase Ten'],
		lowWins: true,
		name: 'Phase 10',
		color: 'var(--mint)',
		blurb: 'Work through ten phases of sets and runs. First to finish phase 10 wins.',
		Art: PhaseTenCards,
		about: {
			title: 'Phase 10 Score Keeper: Free Scoring App',
			tagline: 'Ten phases of sets and runs. Make them all with the fewest points.',
			facts: ['2–6 players', 'Phase 10 deck', 'Fewest points wins'],
			HeroArt: Phase10HeroArt,
			scoring: [
				'Make your phase in a hand to move on to the next one.',
				'When someone goes out, everyone else scores the cards left in their hand. Only one player goes out.',
				'5 for a 1–9, 10 for a 10–12, 15 for a Skip and 25 for a Wild.',
			],
			houseRules: [
				'The game ends with the hand where anyone makes phase 10.',
				'Of the players who made it, the fewest points wins.',
				'Tied on points? Replay phase 10, and the first one out wins.',
				'Late arrivals can join mid-game and start on phase 1.',
				'Tap any round to fix a score or delete it.',
			],
			description:
				'Free Phase 10 scoring app. Track every player’s phase, tap leftover cards to add up points. Works offline, no sign-up.',
			empty: {
				title: 'Nobody’s on phase 1 yet',
				hint: 'Shuffle the deck, deal ten cards each and go for two sets of three.',
			},
		},
		howToPlay: () => guide(import('@/components/phase10/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/phase10/score-sheet')),
		storageKey: usePhase10Store.persist.getOptions().name!,
		saved: savedGames(usePhase10Store, summarizePhase10),
		List: lazy(() => import('@/routes/phase10/list')),
		Details: lazy(() => import('@/routes/phase10/details')),
	},
	{
		path: '/golf',
		category: 'cards',
		aliases: ['Six Card Golf', '6 Card Golf', 'Four Card Golf', 'Polish Polka'],
		lowWins: true,
		name: 'Golf',
		color: 'var(--sky)',
		blurb: 'Swap and flip to build the lowest hand. Fewest points after the last hole wins.',
		Art: GolfFlagCard,
		about: {
			tagline: 'Flip, swap and match your way to the lowest hand on the course.',
			facts: ['2+ players', 'One deck', 'Low score wins'],
			HeroArt: GolfHeroArt,
			scoring: [
				'Each hole is one hand. Add up the cards in front of you when it ends.',
				'Number cards count their face value and aces are 1.',
				'Kings are 0, 2s are −2, and jacks and queens are 10.',
				'A matching pair in the same column cancels out to 0.',
				'So a six-card hand scores −6 to 60. The app won’t take a score no hand can make.',
			],
			houseRules: [
				'Nine holes, then the lowest total wins. Play anywhere from 1 to 36 in any game.',
				'Playing four-card golf, or with jokers at −2? Set it per game and the limits follow.',
				'Tied for the lowest after the last hole? You share the win.',
				'Everyone joins before the first hole, so nobody skips a bad one.',
				'Tap any hole to fix a score or delete it.',
			],
			description:
				'Free Golf card game score keeper. Score every hole, play 9 or 18 and crown the lowest score. Works offline, no sign-up.',
			empty: {
				title: 'The course is open',
				hint: 'Deal six cards each, flip two, and tee off on the first game.',
			},
		},
		howToPlay: () => guide(import('@/components/golf/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/golf/score-sheet')),
		storageKey: useGolfStore.persist.getOptions().name!,
		saved: savedGames(useGolfStore, summarizeGolf),
		List: lazy(() => import('@/routes/golf/list')),
		Details: lazy(() => import('@/routes/golf/details')),
	},
	{
		path: '/yahtzee',
		category: 'dice',
		aliases: ['Yatzy', 'Yacht'],
		name: 'Yahtzee',
		color: 'var(--grape)',
		blurb: 'Roll five dice and fill 13 boxes on your card. Highest total wins.',
		Art: DiceArt,
		about: {
			tagline:
				'Five dice, three rolls, thirteen boxes. Roll all five alike and shout “Yahtzee!”',
			facts: ['1+ players', 'Five dice', '13 turns each'],
			HeroArt: YahtzeeHeroArt,
			scoring: [
				'Ones to Sixes: add up the dice showing that number.',
				'Ones to Sixes totaling 63 or more earns a 35-point bonus.',
				'3 or 4 of a kind and Chance: the total of all five dice.',
				'Full house 25, small straight 30, large straight 40, Yahtzee 50.',
				'Every extra Yahtzee after a 50 in the box is worth +100.',
			],
			houseRules: [
				'Each turn, fill one empty box, or scratch one for 0.',
				'The game ends when every card is full. Highest total wins, and ties share it.',
				'Up next is whoever has filled the fewest boxes.',
				'Players can join until every card is full. Tap any box to fix it.',
			],
			description:
				'Free Yahtzee score keeper. A digital score card that adds up the bonuses for you and crowns a champ. Works offline.',
			empty: {
				title: 'The cup’s empty',
				hint: 'Grab five dice and a cup, then start the first game. Thirteen turns, thirteen boxes.',
			},
		},
		howToPlay: () => guide(import('@/components/yahtzee/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/yahtzee/score-sheet')),
		storageKey: useYahtzeeStore.persist.getOptions().name!,
		saved: savedGames(useYahtzeeStore, summarizeYahtzee),
		List: lazy(() => import('@/routes/yahtzee/list')),
		Details: lazy(() => import('@/routes/yahtzee/details')),
	},
	{
		path: '/cribbage',
		category: 'cards',
		aliases: ['Crib', 'Peg board'],
		name: 'Cribbage',
		color: 'var(--tangerine)',
		blurb: 'Peg your way around the board on fifteens, pairs and runs. First to 121 wins.',
		seats: { min: 2, max: 3 },
		Art: CribbageBoardArt,
		about: {
			tagline: 'Fifteen-two, fifteen-four, and a pair is six. Peg your way to 121.',
			facts: ['2–3 players or teams', 'One deck + a board', 'Race to 121'],
			HeroArt: CribbageHeroArt,
			scoring: [
				'Pegging: 2 for a fifteen or thirty-one, 2 for a pair, 3+ for a run, 1 for a go or the last card.',
				'The show: count fifteens, pairs, runs, flushes and his nobs in each hand, then the crib.',
				'Cut a jack for the starter? The dealer pegs 2 for his heels.',
				'Peg each score as it happens. One move is 1 to 29 points.',
			],
			houseRules: [
				'First peg to 121 wins on the spot, even in the middle of a hand.',
				'Losers short of 91 are skunked, short of 61 double skunked. We call it out; your table settles up.',
				'Four or six at the table? Play two or three teams, one name per team.',
				'Everyone joins before the first peg. Undo the last move, or tap any move to fix it.',
			],
			description:
				'Free cribbage score keeper and peg board. Peg fifteens, pairs and runs, race to 121, call the skunks. Works offline.',
			empty: {
				title: 'No pegs on the board',
				hint: 'Shuffle up, cut for the first crib, and start the first game. First peg to 121 wins.',
			},
		},
		howToPlay: () => guide(import('@/components/cribbage/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/cribbage/score-sheet')),
		storageKey: useCribbageStore.persist.getOptions().name!,
		saved: savedGames(useCribbageStore, summarizeCribbage),
		List: lazy(() => import('@/routes/cribbage/list')),
		Details: lazy(() => import('@/routes/cribbage/details')),
	},
	{
		path: '/spades',
		category: 'cards',
		aliases: ['Trick taking'],
		name: 'Spades',
		color: 'var(--bubblegum)',
		blurb: 'Two teams bid their tricks and watch out for bags. First to 500 wins.',
		seats: { min: 4, max: 4, hint: 'Partners sit across: 1st and 3rd play 2nd and 4th.' },
		Art: SpadeCards,
		about: {
			tagline: 'Bid what you can take, take what you bid, and watch your bags.',
			facts: ['4 players', '2 teams of partners', 'Race to 500'],
			HeroArt: SpadesHeroArt,
			scoring: [
				'Make your bid: 10 points per trick bid, +1 for every extra trick (a bag).',
				'Get set (take fewer than you bid): lose 10 per trick bid.',
				'Every 10 bags costs your team 100 points.',
				'Nil is worth 100 if you take no tricks, −100 if you take any. Blind nil doubles it.',
			],
			houseRules: [
				'First team to 500 wins. Change the target in any game (100 to 1,000).',
				'Both teams over the line? Higher score wins. Tied? Deal another hand.',
				'A failed nil’s tricks don’t help the partner’s bid, but they still count as bags.',
				'Tap any hand to fix it or delete it.',
			],
			description:
				'Free Spades score keeper for two teams. Track bids, tricks, nil and bags, race to 500, crown the champs. Works offline.',
			empty: {
				title: 'No one’s at the table',
				hint: 'Grab a partner, sit across from each other, deal thirteen each and call your bids.',
			},
		},
		howToPlay: () => guide(import('@/components/spades/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/spades/score-sheet')),
		storageKey: useSpadesStore.persist.getOptions().name!,
		saved: savedGames(useSpadesStore, summarizeSpades),
		List: lazy(() => import('@/routes/spades/list')),
		Details: lazy(() => import('@/routes/spades/details')),
	},
	{
		path: '/euchre',
		category: 'cards',
		aliases: ['Bowers', 'Trick taking'],
		name: 'Euchre',
		color: 'var(--mint)',
		blurb: 'Call trump, march your partner home, and euchre the other team. First to 10 wins.',
		seats: { min: 4, max: 4, hint: 'Partners sit across: 1st and 3rd play 2nd and 4th.' },
		Art: EuchreArt,
		about: {
			title: 'Euchre Scoreboard: Free Score Keeper App',
			headingSuffix: 'scoreboard and score keeper',
			tagline: 'Call trump, go alone if you dare, and never get euchred.',
			facts: ['4 players', '2 teams of partners', 'Race to 10'],
			HeroArt: EuchreHeroArt,
			scoring: [
				'Call trump and take 3 or 4 tricks: 1 point.',
				'Take all 5 (a march): 2 points.',
				'Go alone and take all 5: 4 points.',
				'Callers who take fewer than 3 are euchred: 2 points to the other team.',
			],
			houseRules: [
				'One tap per hand: under the team that called trump, tap how it went.',
				'First team to 10 wins. Play to 5, 7, 11 or anything else, and change any point value to match your table.',
				'Something else happen? Type in each team’s points for that hand.',
				'Name all four players and it tracks whose deal it is.',
				'Tap any hand to fix it or delete it.',
			],
			description:
				'Free Euchre scoreboard for two teams. One tap a hand for makes, marches, loners and euchres. Works offline, no sign-up.',
			empty: {
				title: 'Nobody’s called trump yet',
				hint: 'Grab a partner, sit across from each other, deal five each and turn up the kitty.',
			},
		},
		howToPlay: () => guide(import('@/components/euchre/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/euchre/score-sheet')),
		scoreSheetTitle: 'Euchre Score Sheets & Tally Cards: Free Printable',
		storageKey: useEuchreStore.persist.getOptions().name!,
		saved: savedGames(useEuchreStore, summarizeEuchre),
		List: lazy(() => import('@/routes/euchre/list')),
		Details: lazy(() => import('@/routes/euchre/details')),
	},
	{
		path: '/rook',
		category: 'cards',
		aliases: ['Rook bird', 'Kentucky Discard', 'Trick taking'],
		name: 'Rook',
		color: 'var(--sky)',
		blurb: 'Bid for the nest, name trump and capture the counters. First team to 300 wins.',
		seats: { min: 4, max: 4, hint: 'Partners sit across: 1st and 3rd play 2nd and 4th.' },
		Art: RookArt,
		about: {
			tagline: 'Win the bid, grab the nest, and don’t let the bird fly away.',
			facts: ['4 players', '2 teams of partners', 'Race to 300'],
			HeroArt: RookHeroArt,
			scoring: [
				'Counters: 5s are worth 5, 10s and 14s are 10, the Rook bird is 20. That’s 120 in every hand.',
				'Bids open at 70 and go up in 5s. The high bidder takes the nest and names trump.',
				'Make your bid: each team scores the counters it took.',
				'Get set: the bidders lose what they bid. The other team still scores its counters.',
			],
			houseRules: [
				'Log each hand: who won the bid, the bid, and one team’s counters. The other team gets the rest.',
				'First team to 300 wins. Play to 500 or anything else, and set the lowest bid your table uses.',
				'Playing with the 1s (180 a hand) or a last-trick bonus (200)? Pick it before the first hand.',
				'Name all four players and it tracks whose deal it is.',
				'Tap any hand to fix it or delete it.',
			],
			description:
				'Free Rook score keeper for two teams. Log bids and counters, see who got set, and race to 300. Works offline.',
			empty: {
				title: 'The nest is empty',
				hint: 'Grab a partner, sit across from each other, deal nine each and five to the nest. Then start bidding.',
			},
		},
		howToPlay: () => guide(import('@/components/rook/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/rook/score-sheet')),
		storageKey: useRookStore.persist.getOptions().name!,
		saved: savedGames(useRookStore, summarizeRook),
		List: lazy(() => import('@/routes/rook/list')),
		Details: lazy(() => import('@/routes/rook/details')),
	},
	{
		path: '/hearts',
		category: 'cards',
		aliases: ['Black Lady', 'Black Maria', 'Trick taking'],
		lowWins: true,
		name: 'Hearts',
		color: 'var(--tomato)',
		blurb: 'Duck the hearts and dodge the queen of spades, or shoot the moon. Lowest score wins.',
		seats: { min: 3, max: 6 },
		Art: HeartsCards,
		about: {
			tagline: 'Duck every heart, dodge the queen, or take them all and shoot the moon.',
			facts: ['3–6 players', 'One deck', 'Low score wins'],
			HeroArt: HeartsHeroArt,
			scoring: [
				'Each heart you take is 1 point. The queen of spades is 13.',
				'That’s 26 points in every hand. Points are bad.',
				'Shoot the moon (take every heart and the queen) and everyone else takes 26 instead.',
				'Playing with the jack of diamonds? Whoever takes it scores −10.',
			],
			houseRules: [
				'Once anyone reaches 100, the lowest total wins. Change the target in any game.',
				'Tied for the lowest? Deal another hand to break it.',
				'Moon shots can add 26 to everyone else or take 26 off the shooter. The jack of diamonds is off unless you turn it on.',
				'Every hand has to add up to 26 (16 with the jack), so a miscount gets caught. Everyone joins before the first hand.',
				'Tap any hand to fix a score or delete it.',
			],
			description:
				'Free Hearts score keeper. Score every hand, shoot the moon in one tap, play to 100, lowest wins. Works offline.',
			empty: {
				title: 'No hearts broken yet',
				hint: 'Deal the whole deck, pass three cards left, and lead the two of clubs.',
			},
		},
		howToPlay: () => guide(import('@/components/hearts/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/hearts/score-sheet')),
		storageKey: useHeartsStore.persist.getOptions().name!,
		saved: savedGames(useHeartsStore, summarizeHearts),
		List: lazy(() => import('@/routes/hearts/list')),
		Details: lazy(() => import('@/routes/hearts/details')),
	},
	...ROUND_GAMES.map((config) => roundGame(config, ROUND_GAME_ABOUT[config.key])),
	{
		path: '/mexican-train',
		category: 'tiles',
		aliases: ['Dominoes', 'Domino', 'Trains'],
		lowWins: true,
		name: 'Mexican Train',
		color: 'var(--tomato)',
		blurb: 'Dominoes from double-12 down to double-blank. Fewest pips after 13 rounds wins.',
		seats: { min: 2, max: 8 },
		Art: DominoesArt,
		about: {
			tagline:
				'All aboard! Build your train, ride the Mexican train, and dump your dominoes.',
			facts: ['2–8 players', 'Double-12 dominoes', 'Fewest pips wins'],
			HeroArt: MexicanTrainHeroArt,
			scoring: [
				'Each round starts on the next double down: double-12, then 11, all the way to double-blank.',
				'When someone goes out, everyone else counts the pips left in their hand.',
				'Going out scores 0. If the round blocks, everyone counts what they’re holding.',
				'Add up the pips after every round. The lowest total wins.',
			],
			houseRules: [
				'13 rounds on a double-12 set. Pick a double-6, 9, 15 or 18 set, or play fewer rounds, in any game.',
				'A double-blank left in a hand counts 0. Make it 50 in the game setup if that’s how you play.',
				'Tied for the fewest pips after the last round? You share the win.',
				'Everyone joins before the first round, so nobody skips a big hand.',
				'Tap any round to fix the pips or delete it.',
			],
			description:
				'Free Mexican Train dominoes score keeper. Count the pips from double-12 to double-blank, low score wins. Works offline.',
			empty: {
				title: 'The station’s empty',
				hint: 'Shuffle the dominoes face down, draw your hands, and set the double-12 in the hub.',
			},
		},
		howToPlay: () => guide(import('@/components/mexican-train/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/mexican-train/score-sheet')),
		storageKey: useMexicanTrainStore.persist.getOptions().name!,
		saved: savedGames(useMexicanTrainStore, summarizeMexicanTrain),
		List: lazy(() => import('@/routes/mexican-train/list')),
		Details: lazy(() => import('@/routes/mexican-train/details')),
	},
	{
		path: '/five-crowns',
		category: 'cards',
		aliases: ['5 Crowns'],
		lowWins: true,
		name: 'Five Crowns',
		color: 'var(--sun)',
		blurb: 'Eleven rounds, five suits and a new wild card every deal. Lowest total wins.',
		seats: { min: 1, max: 7 },
		Art: FiveCrownsCardArt,
		about: {
			tagline: 'Five suits, eleven deals, and the wild card changes every round.',
			facts: ['1–7 players', 'Five Crowns deck', 'Low score wins'],
			HeroArt: FiveCrownsHeroArt,
			scoring: [
				'Round 1 deals 3 cards and 3s are wild. Each round deals one more, up to 13 with kings wild.',
				'Go out by laying your whole hand in books and runs. You score 0.',
				'Everyone else gets one more turn, then adds up what’s left in their hand.',
				'Number cards count their face value, J 11, Q 12, K 13. Wilds are 20 and jokers 50.',
			],
			houseRules: [
				'After the last round, the lowest total wins. Tied? You share the win.',
				'Want a shorter game? Pick any first and last round, or count down from kings.',
				'Tap Out for whoever went out. A hand can’t score more than its cards are worth, and somebody has to go out.',
				'Everyone joins before the first deal. Tap a round to fix it.',
			],
			description:
				'Free Five Crowns score keeper. See each round’s wild card, score all 11 deals and crown a winner. Works offline.',
			empty: {
				title: 'The crown’s up for grabs',
				hint: 'Shuffle the deck, deal three cards each, and remember: 3s are wild.',
			},
		},
		howToPlay: () => guide(import('@/components/five-crowns/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/five-crowns/score-sheet')),
		storageKey: useFiveCrownsStore.persist.getOptions().name!,
		saved: savedGames(useFiveCrownsStore, summarizeFiveCrowns),
		List: lazy(() => import('@/routes/five-crowns/list')),
		Details: lazy(() => import('@/routes/five-crowns/details')),
	},
	{
		path: '/canasta',
		category: 'cards',
		aliases: ['Classic Canasta'],
		name: 'Canasta',
		color: 'var(--mint)',
		blurb: 'Meld sevens into canastas and collect your red threes. First to 5,000 wins.',
		seats: {
			min: 2,
			max: 4,
			hint: 'Two or three play alone. Four play as partners: 1st and 3rd against 2nd and 4th.',
		},
		Art: CanastaBasketArt,
		about: {
			tagline: 'Fill the basket: meld seven of a kind, grab the red threes, race to 5,000.',
			facts: ['2–4 players', 'Partners at 4', 'Race to 5,000'],
			HeroArt: CanastaHeroArt,
			scoring: [
				'Natural canasta (no wilds) 500, mixed canasta 300.',
				'Red threes 100 each, 800 for all four. Never melded? They count against you.',
				'Going out 100, or 200 if you go out concealed.',
				'Add the cards you melded, minus the cards left in your hand.',
				'Jokers 50, 2s and aces 20, kings to 8s 10, 7s to 4s and black 3s 5.',
			],
			houseRules: [
				'Enter each side’s hand total, or let Count it up add the bonuses. Only four red threes and 14 canastas fit in the pack.',
				'Your opening meld needs 50 points, 90 from 1,500, 120 from 3,000, and just 15 below zero. We show it for each side.',
				'First side to 5,000 wins. Change the target in any game. Tied for the lead? Play another hand.',
				'Play four as two teams, or two or three players on their own. Tap any hand to fix it or delete it.',
			],
			description:
				'Free Canasta score keeper for 2, 3 or 4 players. Canastas, red threes and going out added up, race to 5,000. Works offline.',
			empty: {
				title: 'The basket’s empty',
				hint: 'Shuffle two decks with the jokers, deal eleven each, and start the first game.',
			},
		},
		howToPlay: () => guide(import('@/components/canasta/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/canasta/score-sheet')),
		storageKey: useCanastaStore.persist.getOptions().name!,
		saved: savedGames(useCanastaStore, summarizeCanasta),
		List: lazy(() => import('@/routes/canasta/list')),
		Details: lazy(() => import('@/routes/canasta/details')),
	},
	{
		path: '/farkle',
		category: 'dice',
		aliases: ['10000', 'Ten Thousand', 'Zilch', 'Greed', 'Hot Dice'],
		name: 'Farkle',
		color: 'var(--mint)',
		blurb: 'Roll six dice, bank your points or push your luck. First to 10,000 sets off the final round.',
		seats: { min: 2 },
		Art: FarkleArt,
		about: FARKLE_ABOUT,
		howToPlay: () => guide(import('@/components/farkle/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/farkle/score-sheet')),
		storageKey: useFarkleStore.persist.getOptions().name!,
		saved: savedGames(useFarkleStore, summarizeFarkle),
		List: lazy(() => import('@/routes/farkle/list')),
		Details: lazy(() => import('@/routes/farkle/details')),
	},
	{
		path: '/skyjo',
		category: 'cards',
		aliases: ['Sky-Jo', 'Skyjo Action', 'Skio'],
		lowWins: true,
		name: 'Skyjo',
		color: 'var(--sky)',
		blurb: 'Flip and swap a grid of 12 cards and clear matching columns. Lowest score wins.',
		seats: { min: 2, max: 8 },
		Art: SkyjoCardArt,
		about: SKYJO_ABOUT,
		howToPlay: () => guide(import('@/components/skyjo/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/skyjo/score-sheet')),
		storageKey: useSkyjoStore.persist.getOptions().name!,
		saved: savedGames(useSkyjoStore, summarizeSkyjo),
		List: lazy(() => import('@/routes/skyjo/list')),
		Details: lazy(() => import('@/routes/skyjo/details')),
	},
	{
		path: '/qwixx',
		category: 'dice',
		aliases: ['Quixx', 'Qwix', 'Roll and write'],
		name: 'Qwixx',
		color: 'var(--tangerine)',
		blurb: 'Cross off numbers in four colored rows and lock them up. Highest score wins.',
		seats: { min: 2, max: 5 },
		Art: QwixxArt,
		about: QWIXX_ABOUT,
		howToPlay: () => guide(import('@/components/qwixx/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/qwixx/score-sheet')),
		storageKey: useQwixxStore.persist.getOptions().name!,
		saved: savedGames(useQwixxStore, summarizeQwixx),
		List: lazy(() => import('@/routes/qwixx/list')),
		Details: lazy(() => import('@/routes/qwixx/details')),
	},
	{
		path: '/skull-king',
		category: 'cards',
		aliases: ['Skullking', 'Pirate', 'Pirates', 'Trick taking', 'Bidding'],
		name: 'Skull King',
		color: 'var(--grape)',
		blurb: 'Bid your tricks over ten pirate rounds. Exact bids score, bonuses for the big captures.',
		seats: {
			min: 2,
			max: 8,
			hint: 'Two players add Graybeard, a ghost hand that takes tricks too.',
		},
		Art: SkullKingCardArt,
		about: SKULL_KING_ABOUT,
		howToPlay: () => guide(import('@/components/skull-king/how-to-play')),
		scoreSheet: () => sheetOf(import('@/components/skull-king/score-sheet')),
		storageKey: useSkullKingStore.persist.getOptions().name!,
		saved: savedGames(useSkullKingStore, summarizeSkullKing),
		List: lazy(() => import('@/routes/skull-king/list')),
		Details: lazy(() => import('@/routes/skull-king/details')),
	},
	{
		path: '/wild-card',
		category: 'other',
		aliases: [
			'Any other game',
			'Wildcard',
			'Score pad',
			'Score sheet',
			'Scorecard',
			'Blank',
			'Custom',
			'Other',
			'Board game',
			'Tally',
		],
		name: 'Wild Card',
		color: 'var(--sky)',
		blurb: 'A blank score pad for any game. Score each round, pick high or low wins.',
		Art: WildCardArt,
		about: WILD_CARD_ABOUT,
		scoreSheet: () => sheetOf(import('@/components/wild-card/score-sheet')),
		storageKey: useWildCardStore.persist.getOptions().name!,
		saved: savedGames(useWildCardStore, summarizeWildCard),
		List: lazy(() => import('@/routes/wild-card/list')),
		Details: lazy(() => import('@/routes/wild-card/details')),
	},
]
