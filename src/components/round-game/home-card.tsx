import GameArt from '@/components/round-game/game-art'
import { Button } from '@/components/ui/button'
import type { RoundGameConfig } from '@/lib/round-games'
import { roundGameStore } from '@/stores/round-game-store'
import { Link } from 'react-router'

/** The home page card for Uno, Rummy, Gin Rummy or Rummikub. */
const RoundGameHomeCard = ({ config }: { config: RoundGameConfig }) => {
	const useStore = roundGameStore(config)
	const gameCount = useStore((state) => state.games.size)

	return (
		<article
			className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl p-5 shadow-[6px_6px_0_var(--ink)]"
			style={{ background: config.color }}
		>
			<GameArt config={config} className="absolute -top-2 -right-4 w-36 rotate-6" />
			<div className="pr-28">
				<h2 className="text-4xl">{config.name}</h2>
				<p className="mt-1 font-bold">{config.blurb}</p>
			</div>
			<div className="mt-auto flex items-center justify-between gap-3">
				<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
					{gameCount === 0
						? 'No games yet'
						: `${gameCount} saved ${gameCount === 1 ? 'game' : 'games'}`}
				</span>
				<Button size="lg" nativeButton={false} render={<Link to={config.path} />}>
					Play
				</Button>
			</div>
		</article>
	)
}

export default RoundGameHomeCard
