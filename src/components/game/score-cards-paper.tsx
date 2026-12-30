import type { CSSProperties } from 'react'
import QrCode from '@/components/game/qr-code'
import { FAINT, INK, LINE, PAPER_WIDTH } from '@/components/game/score-sheet-paper'
import { CARDS_PER_PAGE, sheetDisplayUrl, sheetQrUrl, type SheetCards } from '@/lib/score-sheet'

const cell: CSSProperties = { border: `1px solid ${LINE}` }

/** The grid's height, shared out between a card's rows. */
const GRID_HEIGHT = 276

const Blank = ({ label }: { label: string }) => (
	<div className="flex min-w-0 flex-1 items-end gap-1 text-[11px] font-extrabold">
		<span className="whitespace-nowrap">{label}</span>
		<span className="h-4 min-w-0 flex-1" style={{ borderBottom: `1.5px solid ${INK}` }} />
	</div>
)

/** One small card: a title and blanks, the grid, then the scoring and a QR code. */
const Card = ({
	name,
	path,
	color,
	cards,
}: {
	name: string
	path: string
	color: string
	cards: SheetCards
}) => {
	const tint = `color-mix(in srgb, ${color} 22%, #fff)`
	const hasLabels = cards.groups.some((group) => group.label)
	const columns = cards.groups.flatMap((group) =>
		group.columns.map((label, i) => ({
			label,
			key: `${group.label}-${label}`,
			first: i === 0,
		})),
	)
	const edge = (first: boolean) => (first ? `2px solid ${INK}` : cell.border)
	return (
		<div className="flex flex-col gap-2 p-3">
			<div className="flex items-end gap-3">
				<p
					className="rounded-lg px-2 py-1 font-heading text-[18px] leading-none tracking-wide"
					style={{ background: color, border: `2px solid ${INK}` }}
				>
					{cards.title}
				</p>
				{cards.fields.map((field) => (
					<Blank key={field} label={field} />
				))}
			</div>
			<table
				className="w-full border-collapse text-[10px]"
				style={{ tableLayout: 'fixed', border: `2px solid ${INK}` }}
			>
				<colgroup>
					<col style={{ width: 44 }} />
					{columns.map(({ key, label }) => (
						<col key={key} style={label === 'Partner' ? { width: '34%' } : undefined} />
					))}
				</colgroup>
				<thead>
					{hasLabels && (
						<tr style={{ height: 30 }}>
							<td style={{ ...cell, background: tint }} />
							{cards.groups.map((group) => (
								<th
									key={group.label}
									scope="colgroup"
									colSpan={group.columns.length}
									className="px-1 text-left align-top text-[9px] font-bold"
									style={{ ...cell, borderLeft: edge(true), color: FAINT }}
								>
									{group.label}
								</th>
							))}
						</tr>
					)}
					<tr style={{ height: 18, background: tint }}>
						<th scope="col" className="font-extrabold" style={cell}>
							{cards.rowHeading}
						</th>
						{columns.map(({ key, label, first }) => (
							<th
								key={key}
								scope="col"
								className="font-extrabold"
								style={{ ...cell, borderLeft: edge(first) }}
							>
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{Array.from({ length: cards.rows }, (_, row) => (
						<tr key={row} style={{ height: GRID_HEIGHT / cards.rows }}>
							<th
								scope="row"
								className="font-heading text-[13px] font-normal"
								style={cell}
							>
								{row + 1}
							</th>
							{columns.map(({ key, first }) => (
								<td key={key} style={{ ...cell, borderLeft: edge(first) }} />
							))}
						</tr>
					))}
				</tbody>
			</table>
			<div className="flex items-end gap-3">
				<div className="min-w-0 flex-1 space-y-1.5">
					<div className="flex gap-3">
						{cards.totals.map((label) => (
							<Blank key={label} label={label} />
						))}
					</div>
					<p className="text-[9.5px] font-extrabold">{cards.reminder}</p>
					<p className="text-[9px] font-bold" style={{ color: FAINT }}>
						Keep score on your phone: {sheetDisplayUrl(path)}
					</p>
				</div>
				<QrCode
					value={sheetQrUrl(path)}
					label={`QR code: open the ${name} score keeper`}
					className="size-[64px] shrink-0"
				/>
			</div>
		</div>
	)
}

/**
 * Four small score cards on one Letter or A4 page, with dashed lines to cut
 * along. Each has its own QR code, since the cards end up in different hands.
 */
const ScoreCardsPaper = ({
	name,
	path,
	color,
	cards,
	zoom,
}: {
	name: string
	path: string
	color: string
	cards: SheetCards
	/** Scales the preview to fit a narrow screen. Printing ignores it. */
	zoom?: number
}) => (
	<article
		aria-label={`${name} ${cards.name.toLowerCase()} score sheet`}
		className="score-sheet-paper grid grid-cols-2 font-sans"
		style={{
			width: PAPER_WIDTH,
			zoom,
			background: '#fff',
			color: INK,
			printColorAdjust: 'exact',
			WebkitPrintColorAdjust: 'exact',
		}}
	>
		{Array.from({ length: CARDS_PER_PAGE }, (_, i) => (
			<div
				key={i}
				style={{
					borderRight: i % 2 === 0 ? `1.5px dashed ${FAINT}` : undefined,
					borderBottom: i < 2 ? `1.5px dashed ${FAINT}` : undefined,
				}}
			>
				<Card name={name} path={path} color={color} cards={cards} />
			</div>
		))}
	</article>
)

export default ScoreCardsPaper
