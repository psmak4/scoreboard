import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests run against the production build (`pnpm build`), served by
 * e2e/server.mjs the way Netlify serves it: same _redirects, same service
 * worker. Run them with `pnpm test:e2e` (it builds first).
 *
 * The service worker update test gets its own server, because it changes what
 * that server sends for sw.js and would otherwise show the "new version" bar
 * in every other test running alongside it.
 */
const PORT = 4173
const SW_PORT = 4174
const CI = !!process.env.CI

export default defineConfig({
	testDir: './e2e',
	testMatch: '**/*.spec.ts',
	fullyParallel: true,
	forbidOnly: CI,
	retries: CI ? 1 : 0,
	workers: CI ? 2 : undefined,
	reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: `http://127.0.0.1:${PORT}`,
		trace: 'retain-on-failure',
		launchOptions: {
			// Lets a machine with its own Chromium skip `playwright install`.
			executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
		},
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
			testIgnore: '**/sw-update.spec.ts',
		},
		{
			name: 'sw-update',
			use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${SW_PORT}` },
			testMatch: '**/sw-update.spec.ts',
		},
		{
			// Only runs when E2E_DEPLOY_URL points at a deployed site (see contact-deployed.spec.ts).
			name: 'deployed',
			use: { ...devices['Desktop Chrome'], baseURL: process.env.E2E_DEPLOY_URL },
			testMatch: '**/*.deployed.ts',
		},
	],
	// Against a deployed site there's nothing to serve locally.
	webServer: process.env.E2E_DEPLOY_URL
		? undefined
		: [
				{
					command: `node e2e/server.mjs ${PORT}`,
					url: `http://127.0.0.1:${PORT}/`,
					reuseExistingServer: !CI,
				},
				{
					command: `node e2e/server.mjs ${SW_PORT}`,
					url: `http://127.0.0.1:${SW_PORT}/`,
					reuseExistingServer: !CI,
				},
			],
})
