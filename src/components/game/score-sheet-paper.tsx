import { Fragment, type CSSProperties } from 'react'
import QrCode from '@/components/game/qr-code'
import {
	sheetDisplayUrl,
	sheetFooter,
	sheetQrUrl,
	sheetRows,
	type ScoreSheet,
	type SheetRow,
} from '@/lib/score-sheet'

/** Paper stays paper: black ink on white in dark mode too, and on the printer. */
export const INK = '#1a1a2e'
export const LINE = 'rgba(26, 26, 46, 0.35)'
export const FAINT = 'rgba(26, 26, 46, 0.55)'

/** The sheet's width on screen, in CSS pixels: a printed page's width less its margins. */
export const PAPER_WIDTH = 720

/** Tall enough to write in, short enough that 21 rows and the reminders fit on one page. */
const ROW_HEIGHT = 30

const cell: CSSProperties = { border: `1px solid ${LINE}` }

/**
 * The printable sheet itself: title and blanks, the grid, then how scoring
 * works beside a QR code that opens the game's score keeper. Sized for one
 * Letter or A4 page; on screen it's a preview the page can scale down.
 */
const ScoreSheetPaper = ({
	name,
	path,
	color,
	sheet,
	columns,
	zoom,
}: {
	name: string
	/** The game's landing page, like "/nertz", for the QR code. */
	path: string
	/** The game's color, for the title band and the shaded rows. */
	color: string
	sheet: ScoreSheet
	/** How many name columns to draw. */
	columns: number
	/** Scales the preview to fit a narrow screen. Printing ignores it. */
	zoom?: number
}) => {
	const sub = sheet.perPlayer ?? []
	const span = Math.max(1, sub.length)
	const rows = sheetRows(sheet)
	const footer = sheetFooter(sheet)
	const hasHints = [...rows, ...footer].some((row) => row.hint)
	const labelWidth = hasHints ? 184 : 64
	const nameLabel = sheet.columns.kind === 'teams' ? sheet.columns.label : 'Player'
	const tint = `color-mix(in srgb, ${color} 22%, #fff)`
	const fields = [{ label: 'Date' }, ...(sheet.fields ?? [])]

	const renderRow = (row: SheetRow, heavy = false) => (
		<tr key={row.label} style={{ height: ROW_HEIGHT, background: row.sum ? tint : undefined }}>
			<th
				scope="row"
				style={{
					...cell,
					borderTop: heavy ? `2.5px solid ${INK}` : cell.border,
					textAlign: 'left',
					padding: '0 6px',
					whiteSpace: 'nowrap',
				}}
			>
				<span className="font-heading text-[15px] font-normal tracking-wide">
					{row.label}
				</span>
				{row.hint && (
					<span className="ml-1.5 text-[10.5px] font-bold" style={{ color: FAINT }}>
						{row.hint}
					</span>
				)}
			</th>
			{Array.from({ length: columns * span }, (_, i) => (
				<td
					key={i}
					style={{
						...cell,
						borderTop: heavy ? `2.5px solid ${INK}` : cell.border,
						borderLeft: i % span === 0 ? `2px solid ${INK}` : cell.border,
						background:
							!row.sum && sub[i % span] === 'Total'
								? 'rgba(26, 26, 46, 0.05)'
								: undefined,
					}}
				/>
			))}
		</tr>
	)

	return (
		<article
			aria-label={`${name} score sheet`}
			className="score-sheet-paper font-sans"
			style={{
				width: PAPER_WIDTH,
				zoom,
				background: '#fff',
				color: INK,
				printColorAdjust: 'exact',
				WebkitPrintColorAdjust: 'exact',
			}}
		>
			<header
				className="flex items-end justify-between gap-4 rounded-xl px-4 py-2.5"
				style={{ background: color, border: `2.5px solid ${INK}` }}
			>
				<div className="min-w-0">
					<p className="font-heading text-[30px] leading-none tracking-wide">{name}</p>
					<p className="mt-0.5 text-[13px] font-extrabold">Score sheet</p>
				</div>
				<dl className="flex shrink-0 gap-3 text-[12px] font-extrabold">
					{fields.map((field) => (
						<div key={field.label} className="flex items-end gap-1">
							<dt>{field.label}</dt>
							<dd
								className="min-w-[88px] px-1 text-center text-[13px]"
								style={{ borderBottom: `1.5px solid ${INK}` }}
							>
								{field.value ?? ''}
							</dd>
						</div>
					))}
				</dl>
			</header>

			<p className="mt-2 mb-2 text-[12.5px] font-bold">{sheet.intro}</p>

			<table
				className="w-full border-collapse text-[11px]"
				style={{ tableLayout: 'fixed', border: `2.5px solid ${INK}` }}
			>
				<colgroup>
					<col style={{ width: labelWidth }} />
					{Array.from({ length: columns * span }, (_, i) => (
						<col key={i} />
					))}
				</colgroup>
				<thead>
					<tr style={{ height: 40 }}>
						<th
							scope="col"
							rowSpan={sub.length > 0 ? 2 : 1}
							className="font-heading text-[14px] font-normal tracking-wide"
							style={{
								...cell,
								background: tint,
								textAlign: 'left',
								padding: '0 6px',
							}}
						>
							{sheet.rowHeading}
						</th>
						{Array.from({ length: columns }, (_, i) => (
							<th
								key={i}
								scope="colgroup"
								colSpan={span}
								style={{
									...cell,
									borderLeft: `2px solid ${INK}`,
									verticalAlign: 'top',
									textAlign: 'left',
									padding: '2px 5px',
								}}
							>
								<span className="text-[9.5px] font-bold" style={{ color: FAINT }}>
									{nameLabel} {i + 1}
								</span>
							</th>
						))}
					</tr>
					{sub.length > 0 && (
						<tr style={{ height: 18 }}>
							{Array.from({ length: columns }, (_, i) => (
								<Fragment key={i}>
									{sub.map((label, j) => (
										<th
											key={label}
											scope="col"
											className="text-[9.5px] font-extrabold tracking-wide uppercase"
											style={{
												...cell,
												background: tint,
												borderLeft:
													j === 0 ? `2px solid ${INK}` : cell.border,
											}}
										>
											{label}
										</th>
									))}
								</Fragment>
							))}
						</tr>
					)}
				</thead>
				<tbody>{rows.map((r) => renderRow(r))}</tbody>
				{footer.length > 0 && <tfoot>{footer.map((r, i) => renderRow(r, i === 0))}</tfoot>}
			</table>

			<footer className="mt-3 flex items-start gap-4">
				<section className="min-w-0 flex-1" aria-label="How scoring works">
					<h3 className="font-heading text-[16px] font-normal tracking-wide">
						How scoring works
					</h3>
					<div className="mt-1 flex gap-4">
						<ul className="min-w-0 flex-1 space-y-0.5 text-[11.5px] leading-snug font-bold">
							{sheet.reminders.map((line) => (
								<li key={line} className="flex gap-1.5">
									<span aria-hidden="true">•</span>
									<span>{line}</span>
								</li>
							))}
						</ul>
						{sheet.table && (
							<table className="shrink-0 border-collapse self-start text-[10px] leading-tight">
								<thead>
									<tr style={{ background: tint }}>
										{sheet.table.columns.map((column) => (
											<th
												key={column}
												scope="col"
												className="px-1.5 py-0.5 text-left font-extrabold"
												style={cell}
											>
												{column}
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{sheet.table.rows.map(([label, value]) => (
										<tr key={label}>
											<th
												scope="row"
												className="px-1.5 py-[1px] text-left font-extrabold"
												style={cell}
											>
												{label}
											</th>
											<td className="px-1.5 py-[1px] font-bold" style={cell}>
												{value}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>
				</section>
				<div className="flex w-[150px] shrink-0 flex-col items-center text-center">
					<QrCode
						value={sheetQrUrl(path)}
						label={`QR code: open the ${name} score keeper`}
						className="size-[96px]"
					/>
					<p className="mt-1 text-[10.5px] leading-tight font-extrabold">
						Scan to keep score on your phone. Free, works offline.
					</p>
					<p className="mt-0.5 text-[9.5px] font-bold break-all" style={{ color: FAINT }}>
						{sheetDisplayUrl(path)}
					</p>
				</div>
			</footer>
		</article>
	)
}

export default ScoreSheetPaper
