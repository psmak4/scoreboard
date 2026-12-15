import GameLanding from '@/components/game/landing/game-landing'
import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import GameArt from '@/components/round-game/game-art'
import { joinNames, rankByTotal } from '@/lib/player-colors'
import type { GameEntry } from '@/lib/games'
import type { RoundGameConfig } from '@/lib/round-games'
import {
	addGame,
	deleteGame,
	getWinners,
	progressLabel,
	roundGameStore,
	scorePlayers,
	summarizeGame,
} from '@/stores/round-game-store'

/**
 * Saved games for Uno, Rummy, Gin Rummy or Rummikub, newest first. Games with
 * landing page content in the registry get the full landing page.
 */
const RoundGameList = ({ config, game }: { config: RoundGameConfig; game: GameEntry }) => {
	const useStore = roundGameStore(config)
	const games = useStore((state) => state.games)

	if (game.about) {
		return (
			<GameLanding
				game={game}
				games={games}
				summarize={(g) => summarizeGame(config, g)}
				onNewGame={(table) => addGame(config, table)}
				onDeleteGame={(id) => deleteGame(config, id)}
			/>
		)
	}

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
