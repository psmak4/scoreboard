import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import GameArt from '@/components/round-game/game-art'
import { joinNames, rankByTotal } from '@/lib/player-colors'
import type { RoundGameConfig } from '@/lib/round-games'
import {
	addGame,
	deleteGame,
	getWinners,
	roundGameStore,
	scorePlayers,
	type RoundGame,
} from '@/stores/round-game-store'

const progressLabel = (config: RoundGameConfig, game: RoundGame) => {
	const played = game.rounds.length
	if (config.goal.kind === 'rounds') {
		return played === 0
			? `${game.goal} ${config.handWord}s · Not started`
			: `${played} of ${game.goal} ${config.handWord}s played`
	}
	if (played === 0) return `To ${game.goal} · Not started`
	return `${played} ${played === 1 ? config.handWord : `${config.handWord}s`} · to ${game.goal}`
}

/** Saved games for Uno, Rummy, Gin Rummy or Rummikub, newest first. */
const RoundGameList = ({ config }: { config: RoundGameConfig }) => {
	const useStore = roundGameStore(config)
	const games = useStore((state) => state.games)

	return (
		<SavedGamesList
			title={config.name}
			path={config.path}
			art={<GameArt config={config} className="animate-wiggle w-32" />}
			emptyHint={config.emptyHint}
			games={games}
			onNewGame={() => addGame(config)}
			onDeleteGame={(id) => deleteGame(config, id)}
			chips={(game) => game.players}
			status={(game) => {
				const winners = getWinners(config, game)
				const leader = rankByTotal(scorePlayers(config, game))[0]?.player

				if (winners.length > 0) {
					return (
						<WonBadge>
							{winners.length === 1
								? `${winners[0].name} won`
								: `${joinNames(winners.map((p) => p.name))} tied`}
						</WonBadge>
					)
				}
				return (
					<>
						<ProgressBadge>{progressLabel(config, game)}</ProgressBadge>
						{game.rounds.length > 0 && leader && (
							<StatusNote>
								{leader.name} leads with {leader.total}
							</StatusNote>
						)}
					</>
				)
			}}
		/>
	)
}

export default RoundGameList
