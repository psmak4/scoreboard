import { Component, type ReactNode } from 'react'
import { trackError } from '@/lib/analytics'

type Props = {
	/** What to show instead of the children once one of them throws. */
	fallback: (error: unknown) => ReactNode
	children: ReactNode
}

type State = { error: unknown; failed: boolean }

/**
 * Catches a crash below it and shows `fallback` instead of a blank page.
 * Give it a `key` that changes on navigation to start fresh on the next page.
 */
class ErrorBoundary extends Component<Props, State> {
	state: State = { error: null, failed: false }

	static getDerivedStateFromError(error: unknown): State {
		return { error, failed: true }
	}

	componentDidCatch(error: unknown) {
		console.error('Scoreboard hit an error', error)
		trackError(error, 'error_screen')
	}

	render() {
		return this.state.failed ? this.props.fallback(this.state.error) : this.props.children
	}
}

export default ErrorBoundary
