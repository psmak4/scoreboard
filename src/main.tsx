import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from '@/App'
import AppShell from '@/app-shell'
import { startAnalytics } from '@/lib/analytics'
import { listenForInstallPrompt } from '@/lib/install-prompt'
import { prerenderState } from '@/lib/prerender'
import { reloadOnStaleChunk } from '@/lib/reload-on-stale-chunk'
import './index.css'

listenForInstallPrompt()
reloadOnStaleChunk()
startAnalytics()

const container = document.getElementById('root')!
const app = (
	<AppShell>
		<BrowserRouter>
			<App />
		</BrowserRouter>
	</AppShell>
)

// Landing pages arrive with their content already in the HTML (see
// lib/prerender.ts). Pick up where it left off when it's this page's;
// otherwise start over.
const state = prerenderState()
if (state === 'live' || state === 'hold') {
	hydrateRoot(container, app)
} else {
	container.replaceChildren()
	delete document.documentElement.dataset.prerender
	createRoot(container).render(app)
}
