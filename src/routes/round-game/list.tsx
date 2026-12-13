import DeleteGameDialog from '@/components/game/delete-game-dialog'
import { TrophyIcon } from '@/components/game/icons'
import GameArt from '@/components/round-game/game-art'
import { Button } from '@/components/ui/button'
import { joinNames, playerColor, rankByTotal } from '@/lib/player-colors'
import type { RoundGameConfig } from '@/lib/round-games'
import {
	addGame,
	deleteGame,
	getWinners,
	roundGameStore,
	scorePlayers,
	type RoundGame,
} from '@/stores/round-game-store'
import { Link, useNavigate } from 'react-router'

const dateFormat = new Intl.DateTimeFormat(undefined, {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
})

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
	const navigate = useNavigate()

	const handleStartNewGameClick = () => {
		const newGameId = addGame(config)

		navigate(`${config.path}/${newGameId}`)
	}

	const sortedGames = [...games.values()].sort(
		(a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
	)

	return (
		<section className="space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-5xl">{config.name}</h1>
					<p className="mt-1 font-bold text-muted-foreground">
						Your saved games, newest first.
					</p>
				</div>
				<Button size="lg" onClick={handleStartNewGameClick}>
					New game
				</Button>
			</div>

			{sortedGames.length === 0 ? (
				<div className="pop flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-10 text-center">
					<GameArt config={config} className="animate-wiggle w-32" />
					<h2 className="text-3xl">No games yet</h2>
					<p className="max-w-xs font-bold text-muted-foreground">{config.emptyHint}</p>
					<Button size="lg" variant="secondary" onClick={handleStartNewGameClick}>
						Start a game
					</Button>
				</div>
			) : (
				<ul className="grid gap-4 sm:grid-cols-2">
					{sortedGames.map((game) => {
						const winners = getWinners(config, game)
						const leader = rankByTotal(scorePlayers(config, game))[0]?.player
						const startedAt = dateFormat.format(game.createdAt)

						return (
							<li
								key={game.id}
								className="pop relative flex items-start gap-3 rounded-2xl bg-white p-4 transition-transform has-[a:hover]:-translate-y-0.5"
							>
								<div className="min-w-0 flex-1 space-y-2">
									<Link
										to={`${config.path}/${game.id}`}
										className="block font-heading text-xl tracking-wide outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-4 focus-visible:after:ring-ring/60"
									>
										{startedAt}
									</Link>
									<div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
										{winners.length > 0 ? (
											<span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sun px-2.5 py-0.5">
												<TrophyIcon className="size-4" />
												{winners.length === 1
													? `${winners[0].name} won`
													: `${joinNames(winners.map((p) => p.name))} tied`}
											</span>
										) : (
											<>
												<span className="rounded-full border-2 border-ink bg-butter px-2.5 py-0.5">
													{progressLabel(config, game)}
												</span>
												{game.rounds.length > 0 && leader && (
													<span className="text-muted-foreground">
														{leader.name} leads with {leader.total}
													</span>
												)}
											</>
										)}
									</div>
									{game.players.length > 0 ? (
										<ul className="flex flex-wrap gap-1.5" aria-label="Players">
											{game.players.map((player) => (
												<li
													key={player.id}
													className="rounded-full border-2 border-ink px-2 py-0.5 text-xs font-extrabold"
													style={{
														background: playerColor(player.colorIndex),
													}}
												>
													{player.name}
												</li>
											))}
										</ul>
									) : (
										<p className="text-sm font-bold text-muted-foreground">
											No players yet
										</p>
									)}
								</div>
								<div className="relative z-10">
									<DeleteGameDialog
										createdAt={game.createdAt}
										onDelete={() => deleteGame(config, game.id)}
									/>
								</div>
							</li>
						)
					})}
				</ul>
			)}
		</section>
	)
}

export default RoundGameList
