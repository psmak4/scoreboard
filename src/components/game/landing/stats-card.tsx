import type { ReactNode } from 'react'
import { TrophyIcon } from '@/components/game/icons'
import type { GameStats } from '@/lib/game-summary'
import { joinNames, ordinal, playerColor } from '@/lib/player-colors'

const Stat = ({ label, children }: { label: string; children: ReactNode }) => (
	<div className="min-w-0 rounded-2xl border-2 border-ink bg-butter p-3">
		<dt className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
			{label}
		</dt>
		<dd className="mt-1 font-heading text-2xl leading-tight tracking-wide break-words">
			{children}
		</dd>
	</div>
)

/** A game-specific record for the Hall of fame, shown as one more tile. */
export type ExtraStat = { label: string; value: ReactNode }

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const ExtraTiles = ({ extra }: { extra: ExtraStat[] }) => (
	<dl className="grid grid-cols-2 gap-3">
		{extra.map(({ label, value }) => (
			<Stat key={label} label={label}>
				{value}
			</Stat>
		))}
	</dl>
)

/**
 * Games played, the reigning champ, the biggest win, any records the game adds
 * (`extra`) and a small leaderboard.
 */
const StatsCard = ({ stats, extra = [] }: { stats: GameStats; extra?: ExtraStat[] }) => {
	const { finished, saved, champs, biggestWin, leaderboard } = stats

	return (
		<section className="pop space-y-4 rounded-3xl bg-white p-5" aria-labelledby="stats-heading">
			<h2 id="stats-heading" className="text-3xl">
				Hall of fame
			</h2>

			{finished === 0 ? (
				<div className="flex items-center gap-3 rounded-2xl border-3 border-dashed border-ink/40 p-4">
					<span className="grid size-12 shrink-0 place-items-center rounded-xl border-3 border-ink bg-sun">
						<TrophyIcon className="size-7" />
					</span>
					<p className="font-bold">
						No champ yet. Finish a game to claim the crown
						{saved > 0 ? ` (${plural(saved, 'game')} in progress)` : ''}.
					</p>
				</div>
			) : null}
			{finished === 0 && extra.length > 0 && <ExtraTiles extra={extra} />}
			{finished === 0 ? null : (
				<>
					<dl className="grid grid-cols-2 gap-3">
						<Stat label="Finished">
							{finished}
							<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
								of {saved}
							</span>
						</Stat>
						<Stat label="Reigning champ">
							<span className="inline-flex items-center gap-1.5">
								<TrophyIcon className="size-5 shrink-0" />
								{joinNames(champs.map((p) => p.name))}
							</span>
						</Stat>
						{biggestWin && (
							<div className="col-span-2">
								<Stat label="Biggest win">
									{biggestWin.winner.name} by {biggestWin.margin}
									<span className="ml-1 font-sans text-sm font-extrabold text-muted-foreground">
										{shortDate.format(biggestWin.createdAt)}
									</span>
								</Stat>
							</div>
						)}
						{extra.map(({ label, value }) => (
							<Stat key={label} label={label}>
								{value}
							</Stat>
						))}
					</dl>

					{leaderboard.length > 0 && (
						<div>
							<h3 className="text-xl">Most wins</h3>
							<ol className="mt-2 space-y-1.5">
								{leaderboard.map((row, i) => (
									<li
										key={row.name}
										className="flex items-center gap-2 font-extrabold"
									>
										<span className="w-8 text-sm text-muted-foreground">
											{ordinal(i + 1)}
										</span>
										<span
											aria-hidden="true"
											className="size-4 shrink-0 rounded-full border-2 border-ink"
											style={{ background: playerColor(row.colorIndex) }}
										/>
										<span className="min-w-0 flex-1 truncate">{row.name}</span>
										<span className="text-sm tabular-nums">
											{plural(row.wins, 'win')}
											<span className="text-muted-foreground">
												{' '}
												of {row.played}
											</span>
										</span>
									</li>
								))}
							</ol>
						</div>
					)}
				</>
			)}
		</section>
	)
}

export default StatsCard
