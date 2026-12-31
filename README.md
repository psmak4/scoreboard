# Scoreboard

React + TypeScript app built with:

- [Vite](https://vite.dev) — dev server and bundler
- [React Router](https://reactrouter.com) — routing (declarative mode, `<BrowserRouter>` + `<Routes>`)
- [Tailwind CSS v4](https://tailwindcss.com) — styling via `@tailwindcss/vite`
- [shadcn/ui](https://ui.shadcn.com) — components (Base UI, `base-nova` style)
- [Zustand](https://zustand.docs.pmnd.rs) — client state
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app) — installable app that works offline

## Scripts

```sh
pnpm install
pnpm dev       # start the dev server
pnpm build     # type-check and build for production
pnpm preview   # serve the production build
pnpm lint      # run oxlint
pnpm test      # run the Vitest tests
pnpm test:e2e  # build, then run the Playwright end-to-end tests
```

## End-to-end tests

Playwright tests in `e2e/` drive the production build in Chromium. `e2e/server.mjs` serves
`dist/` the way Netlify does (same `_redirects`, real service worker), so offline play and
updates are tested for real. CI runs them on every pull request; the HTML report is attached to
the run.

- `nertz-game.spec.ts`: a whole game, fixing an earlier round, rematch, the share text and image,
  reloading and opening a saved game by its address. Nertz stands in for every game here.
- `skyjo.spec.ts`: a Skyjo game where the round ender's score doubles, a grid no deal can make,
  and tapping the cards.
- `players-groups.spec.ts`: save players, make a group, start a game with it.
- `offline.spec.ts`, `sw-update.spec.ts`: a game played offline, and one surviving an update.
- `cross-tab.spec.ts`: what happens with one game open in two tabs (they don't sync yet; the
  tests marked `test.fail()` describe the fix and will flag when it lands).
- `contact.spec.ts`: what the Contact page sends to Netlify Forms, caught before it leaves.
- `smoke.spec.ts`: every page loads, and every game in `_redirects` can start a game.
- `contact.deployed.ts`: sends a real message to a deployed site. Skipped unless
  `E2E_DEPLOY_URL` is set; with `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` it also confirms
  Netlify stored it, then deletes it. Run with `pnpm test:e2e:deployed`.

On a machine with its own Chromium, set `PLAYWRIGHT_CHROMIUM_PATH` instead of running
`pnpm exec playwright install chromium`.

## Layout

```
src/
  components/        app components (root-layout.tsx)
  components/game/   pieces every game shares (saved-games list, dialogs, back link)
  components/ui/     shadcn components — add more with `pnpm dlx shadcn@latest add <name>`
  lib/games.tsx      the game registry: routes, Games menu and home cards come from it
  lib/game-store.ts  `createGameStore` and new-player helpers every store uses
  lib/utils.ts       `cn` class-name helper
  routes/            route components
  stores/            Zustand stores, one per game, with their tests
  App.tsx            route definitions (`<Routes>`), built from the registry
  main.tsx           entry point, wraps the app in `<BrowserRouter>`
```

Import from `src` with the `@/` alias, e.g. `import { Button } from '@/components/ui/button'`.

## Offline and installing

Scoreboard is a PWA. The production build adds a web manifest and a Workbox
service worker (`dist/sw.js`) that precaches the app (every game's lazy-loaded
page included, but not the per-page HTML copies or `og/` sharing images, which
are only for crawlers), so the whole app works with no connection once it has
loaded. Every page falls back to `index.html` offline, just as the generated
`_redirects` does on Netlify. The service worker only runs in
`pnpm build` / `pnpm preview`, not in `pnpm dev`.

When a new deploy is out, `src/components/update-prompt.tsx` shows a bar with
**Reload** and **Later**; the new version only takes over on Reload. The app
also checks for a new deploy every hour while it stays open.

Icons live in `public/` (`pwa-192x192.png`, `pwa-512x512.png`,
`maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`) and match the
tomato "S" tile in `favicon.svg`.

## Keeping the screen on, loading and errors

- **Screen on:** every game page's top row (`BackLink`) has a "Screen on" switch
  (`src/components/game/keep-awake-toggle.tsx`). While it's on (the default, remembered in
  `scoreboard-settings`), the Screen Wake Lock API keeps the phone from dimming, and the lock is
  asked for again whenever the page comes back into view (`src/lib/wake-lock.ts`). Browsers
  without the API get no switch.
- **Loading:** lazy pages show `src/components/page-loading.tsx` (bobbing SCOREBOARD tiles, still under
  reduced motion) after a short delay.
- **Errors:** each page sits in its own error boundary (reset on navigation), with a last-resort
  one around the whole app. The error screen never touches storage: Try again reloads, Go home
  opens `/`, and on a game page it offers that game's raw saved data as a download
  (`src/lib/raw-game-data.ts`, via the registry's `storageKey`). A damaged game is skipped on its
  landing page instead of crashing it, and a save that can't be parsed at all is copied to
  `<key>:unreadable` before the store starts empty (`src/lib/persist-storage.ts`).

## Adding a game

1. **Store:** add `src/stores/<game>-store.ts`. Create it with `createGameStore` (pick a new
   `scoreboard-<game>-games` key, version 1), give it `roundsPlayed` (how far a game has got, for
   the anonymous usage counts) and add players with `newPlayer`. Keep the scoring rules as plain
   functions in the same file, and cover them in `<game>-store.test.ts`.
2. **Pages:** add `src/routes/<game>/list.tsx` (render `SavedGamesList` with the game's status
   badges) and `src/routes/<game>/details.tsx` (start with `GameNotFound` and `BackLink`).
3. **Register it:** add one entry to `GAMES` in `src/lib/games.tsx`. Its route, Games menu item
   and home page tile appear from that, and its pages load only when opened. Give it a `category`
   (cards, dice or tiles: the home page filter chips and the Games menu groups), `aliases` (other
   names the home page search should find it by), and `saved: savedGames(useStore, summarizeGame)`
   so it shows up in Continue playing and Recently played.
4. Add its storage key to `src/stores/storage-keys.test.ts`. The end-to-end smoke test picks the
   game up on its own from the built `_redirects`.
5. **Landing page (every game gets one):** give its registry entry an `about` (tagline, facts,
   hero art, scoring and house rules, search description, empty state), add a `summarizeGame` to
   its store that returns a `GameSummary`, and render `GameLanding` from its list page (see
   `src/routes/nertz/list.tsx`). Pass `lowWins` for games where the lowest total wins. For Uno,
   Rummy, Gin Rummy, Rummikub and Skip-Bo, add the game's key to `ROUND_GAME_ABOUT` in `games.tsx`;
   the shared round-game list picks it up.
6. **How to play (every game gets one):** add `src/components/<game>/how-to-play.ts` exporting a
   `HowToPlay` (see `src/lib/how-to-play.ts`: description, intro, sections, common questions and
   the sources you checked the rules against) and
   point the registry entry's `howToPlay` at it (round games: `ROUND_GAME_HOW_TO_PLAY`). That adds
   `/<game>/how-to-play`, its prerendered HTML, sharing image and sitemap entry, the "How to play"
   button on the rules card, the in-game "Rules" link and a tile on `/how-to-play`.
7. **Score sheet (every game gets one):** add `src/components/<game>/score-sheet.ts` exporting a
   `ScoreSheet` (see `src/lib/score-sheet.ts`: columns, rows, short scoring reminders) and point
   the registry entry's `scoreSheet` at it (round games: `ROUND_GAME_SCORE_SHEET`). That adds the
   printable `/<game>/score-sheet` page with its QR code, its prerendered HTML, sharing image and
   sitemap entry, the "Score sheet" button on the rules card and a tile on `/score-sheets`.
   `score-sheet.test.ts` checks it fits one page. Optional extras (see Euchre): `cards` for
   four-to-a-page layouts and `guide` for help and questions under the sheet.
8. **Saved players:** seat players with `newPlayer(seat, ...)` and rematch/group tables with
   `seatTable`, keep the optional `profileId` on the game's player type, and pass it through
   `summarizeGame` (use `profileField`) so the Hall of fame follows saved players across games.
   Give the registry entry `seats` if the game has player-count rules, so "Start with a group"
   checks them, and pass `seated` (and `maxPlayers`) to `AddPlayerDialog`.

## Saved players and groups

Players and groups live in `src/stores/roster-store.ts` (key `scoreboard-roster`), saved through
the same `mapAndDateStorage` helper as every game. Games keep their own copy of each player's
name plus an optional `profileId`, so renaming, archiving or deleting a saved player never
changes a game that's been played. The app also asks the browser for persistent storage
(`src/lib/persistent-storage.ts`) the first time something is saved.

## Usage counts

The live site sends anonymous usage counts (`src/lib/analytics.ts`) to `/tally` on its own address,
and a Netlify rule in the built `_redirects` passes them on to PostHog, so ad blockers don't hide
them. The path is `ANALYTICS_PATH` in `src/lib/seo.ts`; `seo-plugin.ts` writes the rule. Anything
that changes what gets sent also needs the Privacy & terms page updated.

## Crash reports

The live site's build uploads its source maps to PostHog, so a crash there points at our file and
line, then deletes them: no `.map` file is ever published. It needs `HOG_PERSONAL_API_KEY` in
Netlify (production only, kept secret), a PostHog personal API key with only the
`error_tracking:write` scope. Without the key, or if the upload fails, the site still builds and
crash reports stay minified. See `vite.config.ts`.

## Search and sharing

`pnpm build` writes an HTML file per page (`index.html`, `about.html`, `privacy.html`, `nertz.html`...) with its
own title, description, canonical URL and Open Graph/Twitter tags, a 1200×630 sharing image per
page in `og/`, `sitemap.xml`, `robots.txt` and Netlify `_redirects`. It's all generated from the
game registry by `seo-plugin.ts` and `src/seo/build.tsx`, so a new game gets them for free.

Each of those pages also has its content prerendered into the HTML (hero, rules card, empty
state), plus schema.org JSON-LD, so crawlers that don't run JavaScript still read it. The build
renders the real app with `StaticRouter` and React's `prerender` (`src/seo/prerender.tsx`), and the
browser hydrates it (`src/main.tsx`). Saved games stay out of the HTML: zustand's hooks return the
empty initial state while hydrating, then fill in. A tiny head script (`src/lib/prerender.ts`)
hides the HTML when it belongs to another route (a saved game served `nertz.html`) and holds the
page body back on devices with saved games, so the empty state never flashes first. Keep
prerendered pages free of `window`/`localStorage` reads during render, or the build fails.

The site's address comes from the `SITE_URL` environment variable if set, else Netlify's URL for the
deploy (so a custom domain is picked up on its own), else the `SITE_URL` constant in `src/lib/seo.ts` (`https://thescoreboard.games`),
which shared results always use. Deploy previews are marked noindex.

Never rename a store's storage key. When a saved game's shape changes, bump the store's version
and add a `migrate` step (see `nertz-store.ts`).
