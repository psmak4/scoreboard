import { DownloadIcon, HomeIcon, RotateCcwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadRawGameData, type RawGameData } from '@/lib/raw-game-data'

type Props = {
	error: unknown
	/** The saved data behind the page, when there is some, offered as a download. */
	data?: RawGameData | null
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error))

/**
 * What a crashed page shows instead of going blank. It never changes saved
 * data: "Try again" reloads the app, which reads everything fresh from the
 * device, and "Go home" opens the home page. Both work offline.
 */
const ErrorScreen = ({ error, data }: Props) => (
	<section role="alert" className="pop mx-auto max-w-lg space-y-4 rounded-3xl bg-card p-6">
		<p className="font-heading text-6xl leading-none" aria-hidden="true">
			🃏💥
		</p>
		<h1 className="text-4xl">Something went wrong</h1>
		<p className="font-bold text-muted-foreground">
			This page hit a snag. Your saved games are safe on this device, and nothing has been
			deleted.
		</p>
		<div className="flex flex-wrap gap-3">
			<Button onClick={() => window.location.reload()}>
				<RotateCcwIcon strokeWidth={2.5} />
				Try again
			</Button>
			<Button variant="outline" nativeButton={false} render={<a href="/" />}>
				<HomeIcon strokeWidth={2.5} />
				Go home
			</Button>
		</div>
		{data && (
			<div className="space-y-2 rounded-2xl border-2 border-dashed border-foreground/40 p-4">
				<p className="text-sm font-bold">
					{data.oneGame
						? 'If this game keeps failing, it may be damaged. Download its data to keep a copy.'
						: 'If this keeps happening, download these saved games to keep a copy.'}
				</p>
				<Button size="sm" variant="outline" onClick={() => downloadRawGameData(data)}>
					<DownloadIcon strokeWidth={2.5} />
					{data.oneGame ? 'Download game data' : 'Download saved games'}
				</Button>
			</div>
		)}
		<details className="text-sm text-muted-foreground">
			<summary className="cursor-pointer font-bold">Technical details</summary>
			<p className="mt-1 font-mono break-words">{message(error)}</p>
		</details>
	</section>
)

export default ErrorScreen
