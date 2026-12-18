import { describe, expect, it } from 'vitest'
import { GAMES } from '@/lib/games'
import { ROUND_GAMES } from '@/lib/round-games'
import { useCanastaStore } from '@/stores/canasta-store'
import { useCribbageStore } from '@/stores/cribbage-store'
import { useFarkleStore } from '@/stores/farkle-store'
import { useEuchreStore } from '@/stores/euchre-store'
import { useRookStore } from '@/stores/rook-store'
import { useFiveCrownsStore } from '@/stores/five-crowns-store'
import { useGolfStore } from '@/stores/golf-store'
import { useMexicanTrainStore } from '@/stores/mexican-train-store'
import { useHeartsStore } from '@/stores/hearts-store'
import { useNertzStore } from '@/stores/nertz-store'
import { usePhase10Store } from '@/stores/phase10-store'
import { useQwixxStore } from '@/stores/qwixx-store'
import { roundGameStore } from '@/stores/round-game-store'
import { useWildCardStore } from '@/stores/wild-card-store'
import { useRosterStore } from '@/stores/roster-store'
import { useSettingsStore } from '@/stores/settings-store'
import { useSkyjoStore } from '@/stores/skyjo-store'
import { useSkullKingStore } from '@/stores/skull-king-store'
import { useSpadesStore } from '@/stores/spades-store'
import { useYahtzeeStore } from '@/stores/yahtzee-store'

/**
 * Saved games (and saved players) live under these localStorage keys and versions. Changing one
 * would hide or break games people already have, so it should be deliberate.
 */
describe('saved-game storage', () => {
	it('keeps every store on its existing key and version', () => {
		const stores = [
			useNertzStore,
			usePhase10Store,
			useGolfStore,
			useYahtzeeStore,
			useCribbageStore,
			useSpadesStore,
			useEuchreStore,
			useRookStore,
			useHeartsStore,
			...ROUND_GAMES.map(roundGameStore),
			useMexicanTrainStore,
			useFiveCrownsStore,
			useCanastaStore,
			useFarkleStore,
			useSkyjoStore,
			useQwixxStore,
			useSkullKingStore,
			useWildCardStore,
			useRosterStore,
			useSettingsStore,
		]
		expect(
			stores.map((s) => {
				const { name, version } = s.persist.getOptions()
				return `${name} v${version}`
			}),
		).toEqual([
			'scoreboard-nertz-games v3',
			'scoreboard-phase10-games v1',
			'scoreboard-golf-games v1',
			'scoreboard-yahtzee-games v1',
			'scoreboard-cribbage-games v1',
			'scoreboard-spades-games v1',
			'scoreboard-euchre-games v1',
			'scoreboard-rook-games v1',
			'scoreboard-hearts-games v1',
			'scoreboard-uno-games v1',
			'scoreboard-rummy-games v1',
			'scoreboard-gin-games v1',
			'scoreboard-rummikub-games v1',
			'scoreboard-skipbo-games v1',
			'scoreboard-mexican-train-games v1',
			'scoreboard-five-crowns-games v1',
			'scoreboard-canasta-games v1',
			'scoreboard-farkle-games v1',
			'scoreboard-skyjo-games v1',
			'scoreboard-qwixx-games v1',
			'scoreboard-skull-king-games v1',
			'scoreboard-wild-card-games v1',
			'scoreboard-roster v1',
			'scoreboard-settings v1',
		])
	})

	it('points each game page at the store its saved games live in', () => {
		expect(GAMES.map((g) => g.storageKey)).toEqual(
			GAMES.map((g) => `scoreboard-${g.path.slice(1)}-games`),
		)
	})
})
