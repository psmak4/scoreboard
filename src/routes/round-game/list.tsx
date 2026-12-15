import GameLanding from '@/components/game/landing/game-landing'
import SavedGamesList, {
	ProgressBadge,
	StatusNote,
	WonBadge,
} from '@/components/game/saved-games-list'
import GameArt from '@/components/round-game/game-art'
import { ginRecords } from '@/components/gin/records'
import { roundGameRecords } from '@/components/round-game/records'
import { rummyRecords } from '@/components/rummy/records'
import type { GameListProps } from '@/lib/games'
import { joinNames, rankByTotal } from '@/lib/player-colors'
import { configFor, type RoundGameConfig } from '@/lib/round-games'
import {
	addGame,
	deleteGame,
	getWinners,
	lastSetup,
	roundGameStore,
	scorePlayers,
	summarizeGame,
	type RoundGame,
} from '@/stores/round-game-store'

const progressLabel = (base: RoundGameConfig, game: RoundGame) => {
	const config = configFor(base, game.mode)
	const played = game.rounds.length
	if (config.goal.kind === 'rounds') {
		return played === 0
			? `${game.goal} ${config.handWord}s · Not started`
			: `${played} of ${game.goal} ${config.handWord}s played`
	}
	if (played === 0) return `To ${game.goal} · Not started`
	return `${played} ${played === 1 ? config.handWord : `${config.handWord}s`} · to ${game.goal}`
}

/**
 * The page for Uno, Rummy, Gin Rummy or Rummikub: the full landing page when
 * the registry gives the game `about` content, else a plain saved-games list.
 */
const RoundGameList = ({
	config,
	game: entry,
	view,
}: GameListProps & { config: RoundGameConfig }) => {
	const useStore = roundGameStore(config)
	const games = useStore((state) => state.games)

	if (entry.about) {
		return (
			<GameLanding
				game={entry}
				view={view}
				games={games}
				summarize={(game) => summarizeGame(config, game)}
				onNewGame={(table) => addGame(config, table, lastSetup(config, games.values()))}
				onDeleteGame={(id) => deleteGame(config, id)}
				extraStats={[
					...roundGameRecords(config, games.values()),
					...(config.key === 'gin' ? ginRecords(games.values()) : []),
					...(config.key === 'rummy' ? rummyRecords(games.values()) : []),
				]}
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
			onNewGame={() => addGame(config, [], lastSetup(config, games.values()))}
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
