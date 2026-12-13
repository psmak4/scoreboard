import {
	CardFan,
	CribbageBoardArt,
	GolfFlagCard,
	PhaseTenCards,
	SpadeCards,
} from '@/components/game/icons'
import { Button } from '@/components/ui/button'
import { useNertzStore } from '@/stores/nertz-store'
import { usePhase10Store } from '@/stores/phase10-store'
import { useGolfStore } from '@/stores/golf-store'
import { useYahtzeeStore } from '@/stores/yahtzee-store'
import { useCribbageStore } from '@/stores/cribbage-store'
import { useSpadesStore } from '@/stores/spades-store'
import { DiceArt } from '@/components/yahtzee/dice-art'
import { Link } from 'react-router'
import RoundGameHomeCard from '@/components/round-game/home-card'
import { ROUND_GAMES } from '@/lib/round-games'

const HomePage = () => {
	const gameCount = useNertzStore((state) => state.games.size)
	const phase10Count = usePhase10Store((state) => state.games.size)
	const golfCount = useGolfStore((state) => state.games.size)
	const yahtzeeCount = useYahtzeeStore((state) => state.games.size)
	const cribbageCount = useCribbageStore((state) => state.games.size)
	const spadesCount = useSpadesStore((state) => state.games.size)

	return (
		<section className="space-y-6">
			<div>
				<h1 className="text-4xl sm:text-5xl">Pick a game</h1>
				<p className="mt-1 text-lg font-bold text-muted-foreground">
					Keep score, crown a winner, skip the pencil.
				</p>
			</div>

			<div className="grid gap-5 sm:grid-cols-2">
				<article className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-tomato p-5 shadow-[6px_6px_0_var(--ink)]">
					<CardFan className="absolute -top-2 -right-4 w-36 rotate-6" />
					<div className="pr-28">
						<h2 className="text-4xl">Nertz</h2>
						<p className="mt-1 font-bold">
							Fast, frantic solitaire where everyone plays at once. First to 100 wins.
						</p>
					</div>
					<div className="mt-auto flex items-center justify-between gap-3">
						<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
							{gameCount === 0
								? 'No games yet'
								: `${gameCount} saved ${gameCount === 1 ? 'game' : 'games'}`}
						</span>
						<Button size="lg" nativeButton={false} render={<Link to="/nertz" />}>
							Play
						</Button>
					</div>
				</article>

				<article className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-mint p-5 shadow-[6px_6px_0_var(--ink)]">
					<PhaseTenCards className="absolute -top-2 -right-4 w-36 rotate-6" />
					<div className="pr-28">
						<h2 className="text-4xl">Phase 10</h2>
						<p className="mt-1 font-bold">
							Work through ten phases of sets and runs. First to finish phase 10 wins.
						</p>
					</div>
					<div className="mt-auto flex items-center justify-between gap-3">
						<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
							{phase10Count === 0
								? 'No games yet'
								: `${phase10Count} saved ${phase10Count === 1 ? 'game' : 'games'}`}
						</span>
						<Button size="lg" nativeButton={false} render={<Link to="/phase10" />}>
							Play
						</Button>
					</div>
				</article>

				<article className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-sky p-5 shadow-[6px_6px_0_var(--ink)]">
					<GolfFlagCard className="absolute -top-2 -right-4 w-36 rotate-6" />
					<div className="pr-28">
						<h2 className="text-4xl">Golf</h2>
						<p className="mt-1 font-bold">
							Swap and flip to build the lowest hand. Fewest points after the last
							hole wins.
						</p>
					</div>
					<div className="mt-auto flex items-center justify-between gap-3">
						<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
							{golfCount === 0
								? 'No games yet'
								: `${golfCount} saved ${golfCount === 1 ? 'game' : 'games'}`}
						</span>
						<Button size="lg" nativeButton={false} render={<Link to="/golf" />}>
							Play
						</Button>
					</div>
				</article>

				<article className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-grape p-5 shadow-[6px_6px_0_var(--ink)]">
					<DiceArt className="absolute -top-2 -right-4 w-36 rotate-6" />
					<div className="pr-28">
						<h2 className="text-4xl">Yahtzee</h2>
						<p className="mt-1 font-bold">
							Roll five dice and fill 13 boxes on your card. Highest total wins.
						</p>
					</div>
					<div className="mt-auto flex items-center justify-between gap-3">
						<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
							{yahtzeeCount === 0
								? 'No games yet'
								: `${yahtzeeCount} saved ${yahtzeeCount === 1 ? 'game' : 'games'}`}
						</span>
						<Button size="lg" nativeButton={false} render={<Link to="/yahtzee" />}>
							Play
						</Button>
					</div>
				</article>

				<article className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-tangerine p-5 shadow-[6px_6px_0_var(--ink)]">
					<CribbageBoardArt className="absolute -top-2 -right-4 w-36 rotate-6" />
					<div className="pr-28">
						<h2 className="text-4xl">Cribbage</h2>
						<p className="mt-1 font-bold">
							Peg your way around the board on fifteens, pairs and runs. First to 121
							wins.
						</p>
					</div>
					<div className="mt-auto flex items-center justify-between gap-3">
						<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
							{cribbageCount === 0
								? 'No games yet'
								: `${cribbageCount} saved ${cribbageCount === 1 ? 'game' : 'games'}`}
						</span>
						<Button size="lg" nativeButton={false} render={<Link to="/cribbage" />}>
							Play
						</Button>
					</div>
				</article>

				<article className="pop relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-bubblegum p-5 shadow-[6px_6px_0_var(--ink)]">
					<SpadeCards className="absolute -top-2 -right-4 w-36 rotate-6" />
					<div className="pr-28">
						<h2 className="text-4xl">Spades</h2>
						<p className="mt-1 font-bold">
							Two teams bid their tricks and watch out for bags. First to 500 wins.
						</p>
					</div>
					<div className="mt-auto flex items-center justify-between gap-3">
						<span className="rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-extrabold">
							{spadesCount === 0
								? 'No games yet'
								: `${spadesCount} saved ${spadesCount === 1 ? 'game' : 'games'}`}
						</span>
						<Button size="lg" nativeButton={false} render={<Link to="/spades" />}>
							Play
						</Button>
					</div>
				</article>

				{ROUND_GAMES.map((config) => (
					<RoundGameHomeCard key={config.key} config={config} />
				))}

				<article className="flex min-h-48 flex-col items-center justify-center gap-1 rounded-3xl border-3 border-dashed border-ink/40 p-5 text-center">
					<h2 className="text-2xl text-ink/70">More games soon</h2>
					<p className="font-bold text-muted-foreground">
						Got a favorite? Shuffle it in later.
					</p>
				</article>
			</div>
		</section>
	)
}

export default HomePage
