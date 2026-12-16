import type { ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import lilitaUrl from '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?url'
import { LOGO_WORDS } from '@/lib/logo-tiles'
import { ordinal, playerColor } from '@/lib/player-colors'
import type { GameSummary } from '@/lib/game-summary'
import { SHARE_SITE_LABEL, formatScore, type ShareResult } from '@/lib/share-result'

/**
 * Draws a finished game's results as a PNG, right on the device (no server,
 * works offline): the game's color and art, the winner, the final standings,
 * and the app's address at the bottom. Built for group chats, where a picture
 * gets noticed and a link doesn't.
 */

const WIDTH = 1080
const PAD = 48
const SHADOW = 16
const CARD_X = PAD
const CARD_W = WIDTH - PAD * 2 - SHADOW
const BORDER = 8
const HEADER_H = 330
const BODY_PAD = 44
const BANNER_H = 150
const ROW_H = 92
const ROW_GAP = 20
const MAX_ROWS = 8
const FOOTER_H = 220

const HEADING = '"Lilita One", "Nunito Variable", sans-serif'
const BODY = '"Nunito Variable", sans-serif'

const PALETTE_NAMES = [
	'ink',
	'butter',
	'sun',
	'tomato',
	'sky',
	'mint',
	'grape',
	'tangerine',
	'bubblegum',
] as const

type Palette = Record<string, string>

/** The Game Night Pop colors as the page has them, by name. */
const readPalette = (): Palette => {
	const style = getComputedStyle(document.documentElement)
	return Object.fromEntries(
		PALETTE_NAMES.map((name) => [name, style.getPropertyValue(`--${name}`).trim() || '#000']),
	)
}

/** Swaps "var(--tomato)" for its hex, since a canvas (and an SVG drawn as an image) can't read CSS. */
const resolve = (color: string, palette: Palette) =>
	color.replace(/var\(--([a-z]+)\)/g, (_, name: string) => palette[name] ?? palette.ink)

let lilitaDataUrl: Promise<string> | undefined

/** Lilita One as a data URL, for art that draws labels as SVG text. Cached by the service worker. */
const lilitaFontData = () =>
	(lilitaDataUrl ??= fetch(lilitaUrl)
		.then((res) => res.blob())
		.then(
			(blob) =>
				new Promise<string>((done, fail) => {
					const reader = new FileReader()
					reader.onload = () => done(String(reader.result))
					reader.onerror = () => fail(reader.error)
					reader.readAsDataURL(blob)
				}),
		))

const loadImage = (src: string) =>
	new Promise<HTMLImageElement>((done, fail) => {
		const img = new Image()
		img.onload = () => done(img)
		img.onerror = () => fail(new Error('Could not draw the game art'))
		img.src = src
	})

/** Renders one of the app's SVG illustrations to an image at the given size. */
const artImage = async (
	Art: ComponentType<{ className?: string }>,
	palette: Palette,
	width: number,
	height: number,
) => {
	const host = document.createElement('div')
	const root = createRoot(host)
	flushSync(() => root.render(<Art />))
	let svg = host.innerHTML
	root.unmount()

	svg = resolve(svg, palette).replace(/currentColor/g, palette.ink)
	// An SVG drawn as an image can't see the page's fonts, so bring the one it uses.
	if (svg.includes('<text')) {
		const font = await lilitaFontData().catch(() => null)
		if (font) {
			svg = svg.replace(
				/(<svg[^>]*>)/,
				`$1<style>@font-face{font-family:'Lilita One';src:url(${font}) format('woff2');}</style>`,
			)
		}
	}
	svg = svg.replace(
		'<svg ',
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" `,
	)
	return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
}

type Ctx = CanvasRenderingContext2D

const font = (ctx: Ctx, size: number, family: string, weight = 400) => {
	ctx.font = `${weight} ${size}px ${family}`
}

/** The biggest size, down to `min`, at which the text fits the width. */
const fitFont = (
	ctx: Ctx,
	text: string,
	family: string,
	weight: number,
	max: number,
	min: number,
	width: number,
) => {
	let size = max
	font(ctx, size, family, weight)
	while (size > min && ctx.measureText(text).width > width) {
		size -= 2
		font(ctx, size, family, weight)
	}
	return size
}

/** Cuts text to the width with an ellipsis, in the current font. */
const clip = (ctx: Ctx, text: string, width: number) => {
	if (ctx.measureText(text).width <= width) return text
	let cut = text
	while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1)
	return `${cut.trimEnd()}…`
}

/** A chunky Game Night Pop box: ink outline and a hard offset shadow. */
const popBox = (
	ctx: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	{
		fill,
		ink,
		radius,
		border,
		shadow,
	}: { fill: string; ink: string; radius: number; border: number; shadow: number },
) => {
	if (shadow > 0) {
		ctx.fillStyle = ink
		ctx.beginPath()
		ctx.roundRect(x + shadow, y + shadow, w, h, radius)
		ctx.fill()
	}
	ctx.fillStyle = fill
	ctx.beginPath()
	ctx.roundRect(x, y, w, h, radius)
	ctx.fill()
	ctx.lineWidth = border
	ctx.strokeStyle = ink
	ctx.beginPath()
	ctx.roundRect(
		x + border / 2,
		y + border / 2,
		w - border,
		h - border,
		Math.max(0, radius - border / 2),
	)
	ctx.stroke()
}

/** The trophy from the app's winner banner (TrophyIcon), on a 24px grid. */
const drawTrophy = (ctx: Ctx, x: number, y: number, size: number, ink: string) => {
	ctx.save()
	ctx.translate(x, y)
	ctx.scale(size / 24, size / 24)
	ctx.strokeStyle = ink
	ctx.lineWidth = 2.4
	ctx.lineCap = 'round'
	ctx.lineJoin = 'round'
	ctx.stroke(new Path2D('M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z'))
	ctx.stroke(new Path2D('M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3'))
	ctx.restore()
}

/** The SCOREBOARD tiles, as in the header, centered on x. */
const drawLogo = (ctx: Ctx, cx: number, y: number, size: number, palette: Palette) => {
	const tiles = LOGO_WORDS.flat()
	const gap = size * 0.12
	const total = tiles.length * size + (tiles.length - 1) * gap
	let x = cx - total / 2
	for (const { letter, color, tilt } of tiles) {
		ctx.save()
		ctx.translate(x + size / 2, y + size / 2)
		ctx.rotate((tilt * Math.PI) / 180)
		popBox(ctx, -size / 2, -size / 2, size, size, {
			fill: palette[color],
			ink: palette.ink,
			radius: size * 0.28,
			border: Math.max(3, size * 0.09),
			shadow: 0,
		})
		ctx.fillStyle = palette.ink
		font(ctx, size * 0.74, HEADING)
		ctx.textAlign = 'center'
		ctx.textBaseline = 'middle'
		ctx.fillText(letter, 0, size * 0.04)
		ctx.restore()
		x += size + gap
	}
	ctx.textAlign = 'left'
	ctx.textBaseline = 'alphabetic'
}

const shortDate = new Intl.DateTimeFormat(undefined, {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
})

export type ResultImageInput = {
	result: ShareResult
	summary: GameSummary
	/** The game's color, like "var(--tomato)". */
	color: string
	Art: ComponentType<{ className?: string }>
}

/** Draws the results card and returns it as a PNG. */
export const drawResultImage = async ({ result, summary, color, Art }: ResultImageInput) => {
	await Promise.all([
		document.fonts.load(`400 80px "Lilita One"`),
		document.fonts.load(`900 40px "Nunito Variable"`),
		document.fonts.load(`700 30px "Nunito Variable"`),
	]).catch(() => undefined)

	const palette = readPalette()
	const { ink } = palette
	const { standings, winners, game } = result
	const shown = standings.slice(0, MAX_ROWS)
	const hidden = standings.length - shown.length

	const rowsH = shown.length * ROW_H + (shown.length - 1) * ROW_GAP + (hidden > 0 ? 56 : 0)
	const bodyH = BODY_PAD + BANNER_H + 40 + 52 + 24 + rowsH + BODY_PAD
	const cardH = HEADER_H + bodyH
	const height = PAD + cardH + SHADOW + FOOTER_H

	const canvas = document.createElement('canvas')
	canvas.width = WIDTH
	canvas.height = height
	const ctx = canvas.getContext('2d')
	if (!ctx) throw new Error('Canvas is not available')

	// The page.
	ctx.fillStyle = palette.butter
	ctx.fillRect(0, 0, WIDTH, height)

	// The card, white, then the game-colored header on top of it.
	const cardY = PAD
	popBox(ctx, CARD_X, cardY, CARD_W, cardH, {
		fill: '#fff',
		ink,
		radius: 48,
		border: BORDER,
		shadow: SHADOW,
	})
	ctx.save()
	ctx.beginPath()
	ctx.roundRect(CARD_X + BORDER, cardY + BORDER, CARD_W - BORDER * 2, cardH - BORDER * 2, 40)
	ctx.clip()
	ctx.fillStyle = resolve(color, palette)
	ctx.fillRect(CARD_X, cardY, CARD_W, HEADER_H)
	ctx.fillStyle = ink
	ctx.fillRect(CARD_X, cardY + HEADER_H - BORDER / 2, CARD_W, BORDER)
	ctx.restore()

	// Header: name and when, art on the right.
	const artW = 380
	const artH = 264
	const textX = CARD_X + BODY_PAD
	const textW = CARD_W - BODY_PAD * 2 - artW - 16
	try {
		const art = await artImage(Art, palette, artW, artH)
		ctx.drawImage(
			art,
			CARD_X + CARD_W - BODY_PAD - artW + 16,
			cardY + (HEADER_H - artH) / 2,
			artW,
			artH,
		)
	} catch {
		// No art is better than no image.
	}
	ctx.fillStyle = ink
	const nameSize = fitFont(ctx, game.name, HEADING, 400, 124, 64, textW)
	ctx.fillText(game.name, textX, cardY + 60 + nameSize * 0.9)
	const when = shortDate.format(summary.completedAt ?? summary.updatedAt)
	font(ctx, 34, BODY, 900)
	ctx.fillText(clip(ctx, `Final results · ${when}`, textW), textX, cardY + 60 + nameSize + 62)
	font(ctx, 30, BODY, 800)
	ctx.fillText(clip(ctx, summary.progress, textW), textX, cardY + 60 + nameSize + 108)

	// The winner banner, like the app's: sky box, sun trophy tile.
	let y = cardY + HEADER_H + BODY_PAD
	const innerX = CARD_X + BODY_PAD
	const innerW = CARD_W - BODY_PAD * 2 - 8
	popBox(ctx, innerX, y, innerW, BANNER_H, {
		fill: palette.sky,
		ink,
		radius: 32,
		border: 6,
		shadow: 8,
	})
	const tile = 104
	const tileX = innerX + 24
	const tileY = y + (BANNER_H - tile) / 2
	popBox(ctx, tileX, tileY, tile, tile, {
		fill: palette.sun,
		ink,
		radius: 24,
		border: 6,
		shadow: 0,
	})
	drawTrophy(ctx, tileX + 18, tileY + 18, tile - 36, ink)

	const bannerTextX = tileX + tile + 28
	const bannerTextW = innerX + innerW - 24 - bannerTextX
	const [winner] = winners
	const headline =
		winners.length > 1
			? `${winners.map((w) => w.name).join(' & ')} tie!`
			: `${winner.name} wins!`
	ctx.fillStyle = ink
	fitFont(ctx, headline, HEADING, 400, 64, 36, bannerTextW)
	ctx.fillText(clip(ctx, headline, bannerTextW), bannerTextX, y + 80)
	font(ctx, 32, BODY, 900)
	const points = `${formatScore(winner.score)} ${Math.abs(winner.score) === 1 ? 'point' : 'points'}`
	const sub = winners.length > 1 ? `Shared win at ${points}` : points
	ctx.fillText(
		clip(ctx, game.lowWins ? `${sub} · low score wins` : sub, bannerTextW),
		bannerTextX,
		y + BANNER_H - 26,
	)

	// Final standings.
	y += BANNER_H + 40
	font(ctx, 44, HEADING)
	ctx.fillText('Final standings', innerX, y + 42)
	y += 52 + 24

	const winnerIds = new Set(winners.map((w) => w.id))
	let rank = 0
	shown.forEach((player, i) => {
		// Tied players share a place: same score (and same rank, where a game ranks).
		const prev = shown[i - 1]
		if (!prev || prev.score !== player.score || prev.rank !== player.rank) rank = i + 1
		if (winnerIds.has(player.id)) rank = 1

		const rowY = y + i * (ROW_H + ROW_GAP)
		popBox(ctx, innerX, rowY, innerW, ROW_H, {
			fill: resolve(playerColor(player.colorIndex), palette),
			ink,
			radius: 22,
			border: 5,
			shadow: 6,
		})
		const mid = rowY + ROW_H / 2
		ctx.fillStyle = ink
		ctx.textBaseline = 'middle'

		// Place, in a white bubble.
		const bubble = 60
		ctx.fillStyle = '#fff'
		ctx.beginPath()
		ctx.arc(innerX + 22 + bubble / 2, mid, bubble / 2, 0, Math.PI * 2)
		ctx.fill()
		ctx.lineWidth = 4
		ctx.strokeStyle = ink
		ctx.stroke()
		ctx.fillStyle = ink
		ctx.textAlign = 'center'
		font(ctx, rank >= 10 ? 22 : 26, BODY, 900)
		ctx.fillText(ordinal(rank), innerX + 22 + bubble / 2, mid + 1)
		ctx.textAlign = 'left'

		// Score on the right, trophy beside it for winners.
		const score = formatScore(player.score)
		font(ctx, 58, HEADING)
		const scoreW = ctx.measureText(score).width
		const scoreX = innerX + innerW - 28 - scoreW
		ctx.fillText(score, scoreX, mid + 4)
		let nameRight = scoreX - 24
		if (winnerIds.has(player.id)) {
			drawTrophy(ctx, scoreX - 56, mid - 22, 44, ink)
			nameRight -= 56
		}

		// Name, then a short note like "Phase 7".
		const nameX = innerX + 22 + bubble + 22
		font(ctx, 40, BODY, 900)
		const nameText = clip(ctx, player.name, nameRight - nameX)
		ctx.fillText(nameText, nameX, mid + 2)
		if (player.note) {
			const noteX = nameX + ctx.measureText(nameText).width + 16
			font(ctx, 28, BODY, 800)
			if (nameRight - noteX > 60)
				ctx.fillText(clip(ctx, player.note, nameRight - noteX), noteX, mid + 4)
		}
		ctx.textBaseline = 'alphabetic'
	})
	if (hidden > 0) {
		font(ctx, 30, BODY, 900)
		ctx.fillStyle = ink
		ctx.fillText(`+ ${hidden} more`, innerX + 8, y + shown.length * (ROW_H + ROW_GAP) + 26)
	}

	// Footer on the page: the logo and where to get it.
	const footerY = PAD + cardH + SHADOW
	drawLogo(ctx, WIDTH / 2, footerY + 40, 52, palette)
	ctx.fillStyle = ink
	ctx.textAlign = 'center'
	font(ctx, 32, BODY, 900)
	ctx.fillText('Kept score with Scoreboard', WIDTH / 2, footerY + 148)
	font(ctx, 36, HEADING)
	ctx.fillText(SHARE_SITE_LABEL, WIDTH / 2, footerY + 190)
	ctx.textAlign = 'left'

	return new Promise<Blob>((done, fail) =>
		canvas.toBlob(
			(blob) => (blob ? done(blob) : fail(new Error('Could not save the image'))),
			'image/png',
		),
	)
}
