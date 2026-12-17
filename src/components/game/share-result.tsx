import { CheckIcon, DownloadIcon, Share2Icon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { drawResultImage } from '@/components/game/result-image'
import { gameFromPath, track } from '@/lib/analytics'
import { GAMES } from '@/lib/games'
import type { GameSummary } from '@/lib/game-summary'
import { shareFileName, shareResult, shareText, shareTextWithLink } from '@/lib/share-result'

type Props = {
	/** The game's landing page, like "/nertz": picks its name, color and art. */
	path: string
	/** The finished game. */
	summary: GameSummary
}

const canShareFile = (file: File | null) => {
	if (!file || typeof navigator.canShare !== 'function') return false
	try {
		return navigator.canShare({ files: [file] })
	} catch {
		return false
	}
}

const download = (file: File) => {
	const url = URL.createObjectURL(file)
	const link = document.createElement('a')
	link.href = url
	link.download = file.name
	link.click()
	setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * On a finished game: share the result. Phones get the share sheet with a
 * results picture (made on the device, so it works offline) plus a line of
 * text and a link; without a share sheet, the text is copied instead.
 */
const ShareResult = ({ path, summary }: Props) => {
	const entry = GAMES.find((g) => g.path === path)
	// The summary is rebuilt on every render; keep the last one until what it says changes,
	// so the picture is only redrawn when the result does.
	const [stable, setStable] = useState(summary)
	if (stable !== summary && JSON.stringify(stable) !== JSON.stringify(summary)) setStable(summary)
	const result = useMemo(() => (entry ? shareResult(entry, stable) : null), [entry, stable])
	const [file, setFile] = useState<File | null>(null)
	const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

	// Draw the picture ahead of the tap: a share sheet has to open right away.
	useEffect(() => {
		if (!entry || !result) return
		let cancelled = false
		drawResultImage({
			result,
			summary: stable,
			color: entry.color,
			Art: entry.about?.HeroArt ?? entry.Art,
		})
			.then((blob) => {
				if (!cancelled)
					setFile(new File([blob], shareFileName(result.game), { type: 'image/png' }))
			})
			.catch(() => {
				// The text share still works.
			})
		return () => {
			cancelled = true
		}
	}, [entry, result, stable])

	useEffect(() => {
		if (status === 'idle') return
		const timer = setTimeout(() => setStatus('idle'), 2500)
		return () => clearTimeout(timer)
	}, [status])

	if (!entry || !result) return null

	const hasShareSheet = typeof navigator.share === 'function'
	const game = gameFromPath(path)

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(shareTextWithLink(result))
			setStatus('copied')
			track('result_shared', { game, method: 'copy' })
		} catch {
			setStatus('failed')
		}
	}

	const share = async () => {
		const { title, text, url } = shareText(result)
		try {
			if (file && canShareFile(file)) {
				// Many apps drop `url` next to a file, so the link rides in the text.
				await navigator.share({ title, text: `${text} ${url}`, files: [file] })
			} else if (hasShareSheet) {
				await navigator.share({ title, text, url })
			} else {
				await copy()
				return
			}
			track('result_shared', { game, method: 'share_sheet' })
		} catch (error) {
			// Closing the share sheet isn't a failure.
			if (error instanceof DOMException && error.name === 'AbortError') return
			await copy()
		}
	}

	return (
		<>
			<Button size="lg" variant="secondary" onClick={share}>
				{status === 'copied' ? (
					<CheckIcon strokeWidth={3} aria-hidden="true" />
				) : (
					<Share2Icon strokeWidth={3} aria-hidden="true" />
				)}
				{status === 'copied' ? 'Copied!' : hasShareSheet ? 'Share' : 'Copy result'}
			</Button>
			{!hasShareSheet && file && (
				<Button
					size="lg"
					variant="outline"
					onClick={() => {
						download(file)
						track('result_shared', { game, method: 'save_image' })
					}}
				>
					<DownloadIcon strokeWidth={3} aria-hidden="true" />
					Save image
				</Button>
			)}
			<span role="status" className="sr-only">
				{status === 'copied'
					? 'Result copied. Paste it anywhere.'
					: status === 'failed'
						? 'Couldn’t copy the result.'
						: ''}
			</span>
		</>
	)
}

export default ShareResult
