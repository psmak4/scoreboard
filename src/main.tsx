import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from '@/App'
import ErrorBoundary from '@/components/error-boundary'
import ErrorScreen from '@/components/error-screen'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Last resort if the app shell itself crashes; each page also has its own. */}
    <ErrorBoundary
      fallback={(error) => (
        <main className="min-h-svh bg-background px-4 py-10 text-foreground">
          <ErrorScreen error={error} />
        </main>
      )}
    >
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
