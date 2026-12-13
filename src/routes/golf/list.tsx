import DeleteGameDialog from '@/components/game/delete-game-dialog'
import { GolfFlagCard, TrophyIcon } from '@/components/game/icons'
import { Button } from '@/components/ui/button'
import { joinNames, playerColor, rankByLowestTotal } from '@/lib/player-colors'
import { useGolfStore, addGame, deleteGame, getWinners } from '@/stores/golf-store'
import { Link, useNavigate } from 'react-router'

const dateFormat = new Intl.DateTimeFormat(undefined, {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
})

const GolfList = () => {
	const games = useGolfStore((state) => state.games)
	const navigate = useNavigate()

	const handleStartNewGameClick = () => {
		const newGameId = addGame()

		navigate(`/golf/${newGameId}`)
	}

	const sortedGames = [...games.values()].sort(
		(a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
	)

	return (
		<section className="space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-5xl">Golf</h1>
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
					<GolfFlagCard className="animate-wiggle w-32" />
					<h2 className="text-3xl">No games yet</h2>
					<p className="max-w-xs font-bold text-muted-foreground">
						Deal six cards each, flip two, and tee off.
					</p>
					<Button size="lg" variant="secondary" onClick={handleStartNewGameClick}>
						Start a game
					</Button>
				</div>
			) : (
				<ul className="grid gap-4 sm:grid-cols-2">
					{sortedGames.map((game) => {
						const winners = getWinners(game)
						const leader = rankByLowestTotal(game.players)[0]?.player
						const startedAt = dateFormat.format(game.createdAt)

						return (
							<li
								key={game.id}
								className="pop relative flex items-start gap-3 rounded-2xl bg-white p-4 transition-transform has-[a:hover]:-translate-y-0.5"
							>
								<div className="min-w-0 flex-1 space-y-2">
									<Link
										to={`/golf/${game.id}`}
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
													{game.holesPlayed === 0
														? `${game.holeCount} holes · Not started`
														: `${game.holesPlayed} of ${game.holeCount} holes played`}
												</span>
												{game.holesPlayed > 0 && leader && (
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
										onDelete={() => deleteGame(game.id)}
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

export default GolfList
