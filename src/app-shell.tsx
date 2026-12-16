import { StrictMode, type ReactNode } from 'react'
import ErrorBoundary from '@/components/error-boundary'
import ErrorScreen from '@/components/error-screen'
import RevealPrerender from '@/components/reveal-prerender'

/**
 * Everything around the router, shared by the browser (main.tsx) and the
 * build's prerender (src/seo/prerender.tsx) so the two trees match exactly
 * and the prerendered HTML hydrates cleanly.
 */
const AppShell = ({ children }: { children: ReactNode }) => (
	<StrictMode>
		{/* Last resort if the app shell itself crashes; each page also has its own. */}
		<ErrorBoundary
			fallback={(error) => (
				<main className="min-h-svh bg-background px-4 py-10 text-foreground">
					<ErrorScreen error={error} />
					<RevealPrerender />
				</main>
			)}
		>
			{children}
		</ErrorBoundary>
	</StrictMode>
)

export default AppShell
