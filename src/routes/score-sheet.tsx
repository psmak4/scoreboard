import { ArrowLeftIcon, BookOpenIcon, PrinterIcon, SmartphoneIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CommonQuestions, GuideSection } from '@/components/game/guide-section'
import ScoreCardsPaper from '@/components/game/score-cards-paper'
import ScoreSheetPaper, { PAPER_WIDTH } from '@/components/game/score-sheet-paper'
import { Button, buttonVariants } from '@/components/ui/button'
import { gameFromPath, track } from '@/lib/analytics'
import { GAMES, type GameEntry } from '@/lib/games'
import { howToPlayPath } from '@/lib/how-to-play'
import {
	SCORE_SHEETS_INDEX_PATH,
	defaultColumnCount,
	scoreSheetPath,
	type ScoreSheet,
} from '@/lib/score-sheet'
import { cn } from '@/lib/utils'

const linkClass =
	'rounded font-extrabold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/60'

/** The preview's frame around the sheet: padding, border and shadow, in pixels. */
const FRAME = 24 + 6 + 6

/** How much to shrink the sheet so it fits its box on a phone (never grown past full size). */
const useFitZoom = () => {
	const ref = useRef<HTMLDivElement>(null)
	const [zoom, setZoom] = useState(1)
	useEffect(() => {
		const box = ref.current
		if (!box || typeof ResizeObserver === 'undefined') return
		const fit = () => setZoom(Math.min(1, (box.clientWidth - FRAME) / PAPER_WIDTH))
		fit()
		const observer = new ResizeObserver(fit)
		observer.observe(box)
		return () => observer.disconnect()
	}, [])
	return { ref, zoom }
}

/** "Players: 2 3 4 5 6" chips that set how many name columns the sheet has. */
const ColumnPicker = ({
	min,
	max,
	value,
	onChange,
}: {
	min: number
	max: number
	value: number
	onChange: (value: number) => void
}) => (
	<div role="radiogroup" aria-label="Players" className="flex flex-wrap items-center gap-2">
		<span className="font-extrabold">Players</span>
		{Array.from({ length: max - min + 1 }, (_, i) => min + i).map((count) => (
			<button
				key={count}
				type="button"
				role="radio"
				aria-checked={count === value}
				onClick={() => onChange(count)}
				className={cn(
					'grid size-10 place-items-center rounded-xl border-3 border-ink font-heading text-lg outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
					count === value
						? 'bg-primary text-primary-foreground shadow-[3px_3px_0_var(--ink)]'
						: 'bg-card',
				)}
			>
				{count}
			</button>
		))}
	</div>
)

/** Picks between the full-page sheet and the four-to-a-page cards. */
const LayoutPicker = ({
	names,
	value,
	onChange,
}: {
	names: string[]
	value: number
	onChange: (value: number) => void
}) => (
	<div role="radiogroup" aria-label="Layout" className="flex flex-wrap items-center gap-2">
		{names.map((name, i) => (
			<button
				key={name}
				type="button"
				role="radio"
				aria-checked={i === value}
				onClick={() => onChange(i)}
				className={cn(
					'min-h-10 rounded-xl border-3 border-ink px-3 font-heading text-lg outline-none focus-visible:ring-4 focus-visible:ring-ring/60',
					i === value
						? 'bg-primary text-primary-foreground shadow-[3px_3px_0_var(--ink)]'
						: 'bg-card',
				)}
			>
				{name}
			</button>
		))}
	</div>
)

/**
 * A game's printable score sheet at /<game>/score-sheet: a preview of the
 * page with a player count to pick and a Print button (which also saves a
 * PDF). Printing shows the sheet alone, on one page.
 */
const ScoreSheetPage = ({ game, sheet }: { game: GameEntry; sheet: ScoreSheet }) => {
	const { name, color, path } = game
	const { columns } = sheet
	const [count, setCount] = useState(defaultColumnCount(columns))
	// 0 is the full-page sheet, then each of the sheet's card layouts.
	const [layout, setLayout] = useState(0)
	const cards = sheet.cards?.[layout - 1]
	const { ref, zoom } = useFitZoom()
	const others = GAMES.filter((other) => other.scoreSheet && other.path !== path)

	const print = () => {
		track('score_sheet_printed', { game: gameFromPath(path) })
		window.print()
	}

	return (
		<div className="space-y-6">
			<Link
				to={path}
				className="inline-flex items-center gap-1 rounded-lg font-extrabold underline-offset-4 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring/60 print:hidden"
			>
				<ArrowLeftIcon className="size-4" strokeWidth={3} />
				{name} score keeper
			</Link>

			<header
				className="pop rounded-3xl p-6 shadow-[6px_6px_0_var(--ink)] sm:p-8 print:hidden"
				style={{ background: color }}
			>
				<ul className="flex flex-wrap gap-2" aria-label="At a glance">
					{['Free', 'One page', 'Letter or A4'].map((fact) => (
						<li
							key={fact}
							className="rounded-full border-2 border-ink bg-card px-3 py-0.5 text-sm font-extrabold"
						>
							{fact}
						</li>
					))}
				</ul>
				<h1 className="mt-3 text-5xl leading-none sm:text-6xl">{name} score sheet</h1>
				<p className="mt-3 max-w-xl text-lg leading-snug font-extrabold">
					A printable {name} score sheet with the scoring rules on it, and a QR code that
					opens the score keeper if you’d rather use your phone.
				</p>
			</header>

			<section
				className="pop-sm flex flex-col gap-4 rounded-2xl bg-card p-4 sm:flex-row sm:items-center sm:justify-between print:hidden"
				aria-label="Print options"
			>
				{sheet.cards ? (
					<div className="space-y-2">
						<LayoutPicker
							names={[
								sheet.sheetName ?? 'Full page',
								...sheet.cards.map((c) => c.name),
							]}
							value={layout}
							onChange={setLayout}
						/>
						<p className="font-bold text-muted-foreground">
							{cards?.hint ?? sheet.intro}
						</p>
					</div>
				) : columns.kind === 'players' && columns.min < columns.max ? (
					<ColumnPicker
						min={columns.min}
						max={columns.max}
						value={count}
						onChange={setCount}
					/>
				) : (
					<p className="font-extrabold">
						{columns.kind === 'teams'
							? `${columns.count} columns, one per ${columns.label.toLowerCase()}`
							: `${count} players`}
					</p>
				)}
				<Button size="lg" onClick={print}>
					<PrinterIcon strokeWidth={2.5} />
					Print or save PDF
				</Button>
			</section>

			<div
				ref={ref}
				className="overflow-x-auto pr-1.5 pb-1.5 print:overflow-visible print:p-0"
			>
				<div className="pop mx-auto w-fit rounded-xl bg-white p-3 print:rounded-none print:border-0 print:p-0 print:shadow-none">
					{cards ? (
						<ScoreCardsPaper
							name={name}
							path={path}
							color={color}
							cards={cards}
							zoom={zoom < 1 ? zoom : undefined}
						/>
					) : (
						<ScoreSheetPaper
							name={name}
							path={path}
							color={color}
							sheet={sheet}
							columns={count}
							zoom={zoom < 1 ? zoom : undefined}
						/>
					)}
				</div>
			</div>

			{sheet.guide && (
				<div className="space-y-6 print:hidden">
					{sheet.guide.sections.map((section) => (
						<GuideSection key={section.id} section={section} color={color} />
					))}
					<CommonQuestions faq={sheet.guide.faq} />
				</div>
			)}

			<section
				className="pop space-y-4 rounded-3xl bg-sun p-5 text-ink sm:p-6 print:hidden"
				aria-labelledby="phone-heading"
			>
				<h2 id="phone-heading" className="text-3xl">
					Rather skip the pencil?
				</h2>
				<p className="text-lg font-bold">
					Scoreboard keeps score for {name} on your phone, adds it all up and crowns the
					winner. Free, works offline, nothing to sign up for.
				</p>
				<div className="flex flex-wrap gap-3">
					<Link to={path} className={buttonVariants({ size: 'lg' })}>
						<SmartphoneIcon strokeWidth={2.5} />
						Keep score for {name}
					</Link>
					{game.howToPlay && (
						<Link
							to={howToPlayPath(path)}
							className={buttonVariants({ size: 'lg', variant: 'outline' })}
						>
							<BookOpenIcon strokeWidth={2.5} />
							How to play {name}
						</Link>
					)}
				</div>
			</section>

			{others.length > 0 && (
				<nav aria-label="More score sheets" className="space-y-3 print:hidden">
					<h2 className="text-2xl">More printable score sheets</h2>
					<ul className="flex flex-wrap gap-x-4 gap-y-2">
						{others.map((other) => (
							<li key={other.path}>
								<Link to={scoreSheetPath(other.path)} className={linkClass}>
									{other.name}
								</Link>
							</li>
						))}
						<li>
							<Link to={SCORE_SHEETS_INDEX_PATH} className={linkClass}>
								All score sheets
							</Link>
						</li>
					</ul>
				</nav>
			)}
		</div>
	)
}

export default ScoreSheetPage
