/* eslint-disable react/only-export-components -- build-time module, never hot reloaded */
/**
 * Build-time only (see seo-plugin.ts): the pages that get their own static
 * HTML for search engines and link previews, and the layout of each page's
 * sharing image. Never imported by the app itself.
 */
import type { ComponentType, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import satori from 'satori'
import {
	AboutHeroArt,
	ContactHeroArt,
	PrivacyHeroArt,
	RuleBookArt,
	ScoreSheetArt,
} from '@/components/about/art'
import { GAMES, type GameEntry } from '@/lib/games'
import { HOW_TO_PLAY_INDEX_PATH, howToPlayPath, type HowToPlay } from '@/lib/how-to-play'
import { LOGO_WORDS } from '@/lib/logo-tiles'
import { SCORE_SHEETS_INDEX_PATH, scoreSheetPath, type ScoreSheet } from '@/lib/score-sheet'
import {
	ABOUT_DESCRIPTION,
	ABOUT_TITLE,
	CONTACT_DESCRIPTION,
	CONTACT_TITLE,
	HOME_DESCRIPTION,
	HOME_TITLE,
	HOW_TO_PLAY_DESCRIPTION,
	HOW_TO_PLAY_TITLE,
	PRIVACY_DESCRIPTION,
	PRIVACY_TITLE,
	SCORE_SHEETS_DESCRIPTION,
	SCORE_SHEETS_TITLE,
	SITE_NAME,
	gameDescription,
	gameTitle,
	howToPlayTitle,
	scoreSheetTitle,
} from '@/lib/seo'

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

export type SeoPage = {
	/** The route, like "/nertz". */
	path: string
	/** The HTML file written for it, like "nertz.html". */
	file: string
	title: string
	description: string
	/** Its sharing image, like "og/nertz.png". */
	image: string
	imageAlt: string
	/** Draws its sharing image. */
	card: (draw: Draw) => ReactNode
	/** The localStorage keys of the saved games the page shows (see lib/prerender.ts). */
	storageKeys: string[]
	/** True for a game, whose saved games at `${path}/<id>` get its HTML too (for link previews). */
	hasSubpages?: boolean
	/** Its schema.org JSON-LD, given the site's address (no trailing slash). */
	structuredData: (base: string) => object | undefined
}

/** The Game Night Pop colors by name (ink, butter, tomato...), as hex. */
export type Palette = Record<string, string>

export type OgFonts = { heading: ArrayBuffer; body: ArrayBuffer; bodyBlack: ArrayBuffer }

/**
 * Turns an SVG into an <img> source. The plugin rasterizes it with the app's
 * fonts, since some art draws labels as SVG text.
 */
export type Rasterize = (svg: string, width: number) => string

/** The context every image layout gets. */
export type Draw = { palette: Palette; rasterize: Rasterize }

/** An app illustration as an <img> source, with its CSS colors swapped for hex. */
const artSrc = (
	Art: ComponentType<{ className?: string }>,
	{ palette, rasterize }: Draw,
	width: number,
) => {
	const svg = renderToStaticMarkup(<Art />)
		.replace(/var\(--([a-z]+)\)/g, (_, name: string) => palette[name] ?? '#000')
		.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
	return rasterize(svg, width * 2)
}

const resolveColor = (color: string, palette: Palette) =>
	color.replace(/var\(--([a-z]+)\)/, (_, name: string) => palette[name] ?? '#000')

/** The SCOREBOARD tiles, as in the header. */
const LogoTiles = ({ palette, size }: { palette: Palette; size: number }) => (
	<div style={{ display: 'flex', gap: size * 0.12 }}>
		{LOGO_WORDS.flat().map(({ letter, color, tilt }, i) => (
			<div
				key={i}
				style={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					width: size,
					height: size,
					borderRadius: size * 0.28,
					border: `${Math.max(3, size * 0.09)}px solid ${palette.ink}`,
					background: palette[color],
					transform: `rotate(${tilt}deg)`,
					fontFamily: 'Lilita One',
					fontSize: size * 0.66,
					color: palette.ink,
					// Letters sit a touch high in Lilita One's box.
					paddingTop: size * 0.06,
				}}
			>
				{letter}
			</div>
		))}
	</div>
)

/** The frame every sharing image shares: butter page, one chunky card with a hard shadow. */
const Frame = ({
	palette,
	background,
	children,
}: {
	palette: Palette
	background: string
	children: ReactNode
}) => (
	<div
		style={{
			display: 'flex',
			width: OG_WIDTH,
			height: OG_HEIGHT,
			background: palette.butter,
			padding: '36px 52px 52px 36px',
		}}
	>
		<div
			style={{
				display: 'flex',
				flexDirection: 'column',
				// Sized outright: the page minus its padding, leaving room for the shadow.
				// (satori sizes the content box, so take off the padding and border too).
				width: OG_WIDTH - 36 - 52 - 88 - 16,
				height: OG_HEIGHT - 36 - 52 - 72 - 16,
				background,
				border: `8px solid ${palette.ink}`,
				borderRadius: 48,
				boxShadow: `16px 16px 0 ${palette.ink}`,
				padding: '36px 44px',
				color: palette.ink,
				fontFamily: 'Nunito',
			}}
		>
			<LogoTiles palette={palette} size={48} />
			{children}
		</div>
	</div>
)

const Chip = ({ palette, children }: { palette: Palette; children: string }) => (
	<div
		style={{
			display: 'flex',
			background: '#fff',
			border: `4px solid ${palette.ink}`,
			borderRadius: 999,
			padding: '3px 16px',
			fontSize: 24,
			whiteSpace: 'nowrap',
			fontWeight: 900,
		}}
	>
		{children}
	</div>
)

const gameCard = (game: GameEntry) => (draw: Draw) => {
	const { palette } = draw
	const Art = game.about?.HeroArt ?? game.Art
	const name = game.name
	return (
		<Frame palette={palette} background={resolveColor(game.color, palette)}>
			<div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 24 }}>
				<div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
					<div
						style={{
							fontFamily: 'Lilita One',
							fontSize: name.length <= 6 ? 140 : name.length <= 9 ? 112 : 96,
							lineHeight: 1,
							letterSpacing: 2,
						}}
					>
						{name}
					</div>
					<div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.22, marginTop: 12 }}>
						{game.about?.tagline ?? game.blurb}
					</div>
					<div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
						{(game.about?.facts ?? ['Free score keeper', 'Works offline']).map((f) => (
							<Chip key={f} palette={palette}>
								{f}
							</Chip>
						))}
					</div>
				</div>
				<img src={artSrc(Art, draw, 380)} width={380} height={264} />
			</div>
		</Frame>
	)
}

/** A game's how-to-play page: "How to play" over its name, in its color, with its art. */
const howToPlayCard = (game: GameEntry) => (draw: Draw) => {
	const { palette } = draw
	const Art = game.about?.HeroArt ?? game.Art
	const name = game.name
	return (
		<Frame palette={palette} background={resolveColor(game.color, palette)}>
			<div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 24 }}>
				<div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
					<div style={{ fontFamily: 'Lilita One', fontSize: 56, lineHeight: 1 }}>
						How to play
					</div>
					<div
						style={{
							fontFamily: 'Lilita One',
							fontSize: name.length <= 6 ? 132 : name.length <= 9 ? 108 : 92,
							lineHeight: 1,
							letterSpacing: 2,
							marginTop: 6,
						}}
					>
						{name}
					</div>
					<div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.22, marginTop: 14 }}>
						Setup, turns, scoring and how to win, in plain English.
					</div>
				</div>
				<img src={artSrc(Art, draw, 380)} width={380} height={264} />
			</div>
		</Frame>
	)
}

/** A game's score sheet page: its name over "Printable score sheet", in its color, with its art. */
const scoreSheetCard = (game: GameEntry) => (draw: Draw) => {
	const { palette } = draw
	const Art = game.about?.HeroArt ?? game.Art
	const name = game.name
	return (
		<Frame palette={palette} background={resolveColor(game.color, palette)}>
			<div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 24 }}>
				<div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
					<div
						style={{
							fontFamily: 'Lilita One',
							fontSize: name.length <= 6 ? 132 : name.length <= 9 ? 108 : 92,
							lineHeight: 1,
							letterSpacing: 2,
						}}
					>
						{name}
					</div>
					<div
						style={{
							fontFamily: 'Lilita One',
							fontSize: 56,
							lineHeight: 1,
							marginTop: 6,
						}}
					>
						Printable score sheet
					</div>
					<div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
						{['Free', 'Scoring rules', 'Letter or A4'].map((f) => (
							<Chip key={f} palette={palette}>
								{f}
							</Chip>
						))}
					</div>
				</div>
				<img src={artSrc(Art, draw, 380)} width={380} height={264} />
			</div>
		</Frame>
	)
}

const homeCard = (draw: Draw) => {
	const { palette } = draw
	const showcase = GAMES.slice(0, 6)
	// Two rows of three beside the headline.
	return (
		<Frame palette={palette} background="#fff">
			<div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 32 }}>
				<div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
					<div
						style={{
							fontFamily: 'Lilita One',
							fontSize: 76,
							lineHeight: 1.02,
							letterSpacing: 1,
						}}
					>
						Keep score. Crown a winner.
					</div>
					<div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.25, marginTop: 16 }}>
						Free score keeper for Nertz, Phase 10, Yahtzee, Cribbage and more.
					</div>
				</div>
				<div style={{ display: 'flex', flexWrap: 'wrap', width: 392, gap: 16 }}>
					{showcase.map((game) => (
						<div
							key={game.path}
							style={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 112,
								height: 112,
								borderRadius: 28,
								border: `5px solid ${palette.ink}`,
								background: resolveColor(game.color, palette),
							}}
						>
							<img src={artSrc(game.Art, draw, 92)} width={92} height={74} />
						</div>
					))}
				</div>
			</div>
		</Frame>
	)
}

/** A page of the site itself (About, Privacy & terms): a headline, a line under it, its art. */
const pageCard =
	({
		color,
		headline,
		line,
		chips,
		Art,
	}: {
		color: string
		headline: string
		line: string
		chips: string[]
		Art: ComponentType<{ className?: string }>
	}) =>
	(draw: Draw) => {
		const { palette } = draw
		return (
			<Frame palette={palette} background={resolveColor(color, palette)}>
				<div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 24 }}>
					<div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
						<div
							style={{
								fontFamily: 'Lilita One',
								fontSize: 92,
								lineHeight: 1,
								letterSpacing: 1,
							}}
						>
							{headline}
						</div>
						<div
							style={{
								fontSize: 32,
								fontWeight: 900,
								lineHeight: 1.22,
								marginTop: 14,
							}}
						>
							{line}
						</div>
						<div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
							{chips.map((chip) => (
								<Chip key={chip} palette={palette}>
									{chip}
								</Chip>
							))}
						</div>
					</div>
					<img src={artSrc(Art, draw, 380)} width={380} height={264} />
				</div>
			</Frame>
		)
	}

const howToPlayIndexCard = pageCard({
	color: 'var(--sky)',
	headline: 'How to play',
	line: 'Plain-English rules for every game we keep score for.',
	chips: ['Setup', 'Scoring', 'Variations'],
	Art: RuleBookArt,
})

const scoreSheetsIndexCard = pageCard({
	color: 'var(--mint)',
	headline: 'Score sheets',
	line: 'Free printable score sheets with the scoring rules on every page.',
	chips: ['Free', 'Print or PDF', 'Letter or A4'],
	Art: ScoreSheetArt,
})

const aboutCard = pageCard({
	color: 'var(--sun)',
	headline: 'About Scoreboard',
	line: `A free score keeper for ${GAMES.filter((game) => game.category !== 'other').length} card, dice and tile games.`,
	chips: ['Free', 'No sign-up', 'Works offline'],
	Art: AboutHeroArt,
})

const privacyCard = pageCard({
	color: 'var(--mint)',
	headline: 'Privacy & terms',
	line: 'No account, no ads. Your scores stay on your device.',
	chips: ['No account', 'No cookies', 'No ads'],
	Art: PrivacyHeroArt,
})

const contactCard = pageCard({
	color: 'var(--sky)',
	headline: 'Get in touch',
	line: 'Suggest a game, report a bug or ask a question.',
	chips: ['Game ideas', 'Bug reports', 'Questions'],
	Art: ContactHeroArt,
})

/** A plain page of the site, and where it sits, for its structured data. */
const pageData = (path: string, name: string, description: string) => (base: string) => ({
	'@context': 'https://schema.org',
	'@graph': [
		{
			'@type':
				path === '/about' ? 'AboutPage' : path === '/contact' ? 'ContactPage' : 'WebPage',
			name,
			url: `${base}${path}`,
			description,
			isPartOf: { '@id': `${base}/#website` },
		},
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${base}/` },
				{ '@type': 'ListItem', position: 2, name, item: `${base}${path}` },
			],
		},
	],
})

/** A game's rules page, as an article about the game, with its questions and answers. */
const howToPlayData = (game: GameEntry, rules: HowToPlay) => (base: string) => {
	const url = `${base}${howToPlayPath(game.path)}`
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Article',
				headline: `How to play ${game.name}`,
				url,
				description: rules.description,
				about: { '@type': 'Game', name: game.name },
				isPartOf: { '@id': `${base}/#website` },
				publisher: { '@type': 'Organization', name: SITE_NAME, url: `${base}/` },
			},
			{
				'@type': 'FAQPage',
				url,
				mainEntity: rules.faq.map(({ question, answer }) => ({
					'@type': 'Question',
					name: question,
					acceptedAnswer: { '@type': 'Answer', text: answer },
				})),
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${base}/` },
					{
						'@type': 'ListItem',
						position: 2,
						name: game.name,
						item: `${base}${game.path}`,
					},
					{ '@type': 'ListItem', position: 3, name: 'How to play', item: url },
				],
			},
		],
	}
}

/** A game's score sheet: a page about the game, and where it sits under the game. */
const scoreSheetData = (game: GameEntry, sheet: ScoreSheet) => (base: string) => {
	const url = `${base}${scoreSheetPath(game.path)}`
	const name = `${game.name} score sheet`
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebPage',
				name,
				url,
				description: sheet.description,
				about: { '@type': 'Game', name: game.name },
				isAccessibleForFree: true,
				isPartOf: { '@id': `${base}/#website` },
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${base}/` },
					{
						'@type': 'ListItem',
						position: 2,
						name: game.name,
						item: `${base}${game.path}`,
					},
					{ '@type': 'ListItem', position: 3, name: 'Score sheet', item: url },
				],
			},
		],
	}
}

const FREE = { '@type': 'Offer', price: '0', priceCurrency: 'USD' }

/** Scoreboard itself, for the home page's structured data. */
const siteData = (base: string) => ({
	'@context': 'https://schema.org',
	'@graph': [
		{
			'@type': 'WebSite',
			'@id': `${base}/#website`,
			name: SITE_NAME,
			url: `${base}/`,
		},
		{
			'@type': 'WebApplication',
			name: SITE_NAME,
			url: `${base}/`,
			description: HOME_DESCRIPTION,
			applicationCategory: 'GameApplication',
			operatingSystem: 'Any',
			isAccessibleForFree: true,
			offers: FREE,
		},
	],
})

/** One game's score keeper, and where it sits on the site, for its landing page. */
const gameData = (game: GameEntry) => (base: string) => {
	const url = `${base}${game.path}`
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebApplication',
				name: `${game.name} Score Keeper`,
				url,
				description: gameDescription(game),
				applicationCategory: 'GameApplication',
				operatingSystem: 'Any',
				isAccessibleForFree: true,
				offers: FREE,
				about: { '@type': 'Game', name: game.name },
				isPartOf: { '@id': `${base}/#website` },
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${base}/` },
					{ '@type': 'ListItem', position: 2, name: game.name, item: url },
				],
			},
		],
	}
}

/** Every game with a how-to-play guide, and the guide itself. */
const loadGuides = () =>
	Promise.all(
		GAMES.flatMap((game) =>
			game.howToPlay ? [game.howToPlay().then((rules) => ({ game, rules }))] : [],
		),
	)

/** Every game with a printable score sheet, and the sheet itself. */
const loadSheets = () =>
	Promise.all(
		GAMES.flatMap((game) =>
			game.scoreSheet ? [game.scoreSheet().then((sheet) => ({ game, sheet }))] : [],
		),
	)

/**
 * Every page that gets its own HTML: home, About, Privacy & terms, Contact,
 * How to play, Score sheets, and each game's landing page, how-to-play guide
 * and score sheet.
 */
export const seoPages = async (): Promise<SeoPage[]> => [
	{
		path: '/',
		file: 'index.html',
		title: HOME_TITLE,
		description: HOME_DESCRIPTION,
		image: 'og/home.png',
		imageAlt: `${SITE_NAME}: keep score for card and dice games`,
		card: homeCard,
		storageKeys: GAMES.map((game) => game.storageKey),
		structuredData: siteData,
	},
	{
		path: '/about',
		file: 'about.html',
		title: ABOUT_TITLE,
		description: ABOUT_DESCRIPTION,
		image: 'og/about.png',
		imageAlt: `About ${SITE_NAME}: a free score keeper for card, dice and tile games`,
		card: aboutCard,
		storageKeys: [],
		structuredData: pageData('/about', 'About Scoreboard', ABOUT_DESCRIPTION),
	},
	{
		path: '/privacy',
		file: 'privacy.html',
		title: PRIVACY_TITLE,
		description: PRIVACY_DESCRIPTION,
		image: 'og/privacy.png',
		imageAlt: `${SITE_NAME} privacy and terms: nothing collected, scores stay on your device`,
		card: privacyCard,
		storageKeys: [],
		structuredData: pageData('/privacy', 'Privacy & terms', PRIVACY_DESCRIPTION),
	},
	{
		path: '/contact',
		file: 'contact.html',
		title: CONTACT_TITLE,
		description: CONTACT_DESCRIPTION,
		image: 'og/contact.png',
		imageAlt: `Contact ${SITE_NAME}: suggest a game, report a bug or ask a question`,
		card: contactCard,
		storageKeys: [],
		structuredData: pageData('/contact', 'Contact', CONTACT_DESCRIPTION),
	},
	{
		path: HOW_TO_PLAY_INDEX_PATH,
		file: 'how-to-play.html',
		title: HOW_TO_PLAY_TITLE,
		description: HOW_TO_PLAY_DESCRIPTION,
		image: 'og/how-to-play.png',
		imageAlt: `How to play: rules for every game on ${SITE_NAME}`,
		card: howToPlayIndexCard,
		storageKeys: [],
		structuredData: pageData(HOW_TO_PLAY_INDEX_PATH, 'How to play', HOW_TO_PLAY_DESCRIPTION),
	},
	...(await loadGuides()).map(({ game, rules }) => {
		const slug = game.path.slice(1)
		return {
			path: howToPlayPath(game.path),
			file: `${slug}/how-to-play.html`,
			title: howToPlayTitle(game),
			description: rules.description,
			image: `og/${slug}-how-to-play.png`,
			imageAlt: `How to play ${game.name}: the rules, explained`,
			card: howToPlayCard(game),
			storageKeys: [],
			structuredData: howToPlayData(game, rules),
		}
	}),
	{
		path: SCORE_SHEETS_INDEX_PATH,
		file: 'score-sheets.html',
		title: SCORE_SHEETS_TITLE,
		description: SCORE_SHEETS_DESCRIPTION,
		image: 'og/score-sheets.png',
		imageAlt: `Free printable score sheets from ${SITE_NAME}`,
		card: scoreSheetsIndexCard,
		storageKeys: [],
		structuredData: pageData(SCORE_SHEETS_INDEX_PATH, 'Score sheets', SCORE_SHEETS_DESCRIPTION),
	},
	...(await loadSheets()).map(({ game, sheet }) => {
		const slug = game.path.slice(1)
		return {
			path: scoreSheetPath(game.path),
			file: `${slug}/score-sheet.html`,
			title: scoreSheetTitle(game),
			description: sheet.description,
			image: `og/${slug}-score-sheet.png`,
			imageAlt: `Printable ${game.name} score sheet`,
			card: scoreSheetCard(game),
			storageKeys: [],
			structuredData: scoreSheetData(game, sheet),
		}
	}),
	...GAMES.map((game) => {
		const slug = game.path.slice(1)
		return {
			path: game.path,
			file: `${slug}.html`,
			title: gameTitle(game),
			description: gameDescription(game),
			image: `og/${slug}.png`,
			imageAlt: `${game.name} score keeper on ${SITE_NAME}`,
			card: gameCard(game),
			storageKeys: [game.storageKey],
			hasSubpages: true,
			structuredData: gameData(game),
		}
	}),
]

/** Lays out a page's sharing image as SVG; the plugin turns it into a PNG. */
export const renderOgSvg = (page: SeoPage, draw: Draw, fonts: OgFonts) =>
	satori(page.card(draw), {
		width: OG_WIDTH,
		height: OG_HEIGHT,
		fonts: [
			{ name: 'Lilita One', data: fonts.heading, weight: 400, style: 'normal' },
			{ name: 'Nunito', data: fonts.body, weight: 800, style: 'normal' },
			{ name: 'Nunito', data: fonts.bodyBlack, weight: 900, style: 'normal' },
		],
	})

export { renderPage } from '@/seo/prerender'
export { prerenderScript } from '@/lib/prerender'
