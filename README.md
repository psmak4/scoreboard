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
```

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
service worker (`dist/sw.js`) that precaches every file in the build, every
game's lazy-loaded page included, so the whole app works with no connection
once it has loaded. Unknown URLs fall back to `index.html` offline, just as
`public/_redirects` does on Netlify. The service worker only runs in
`pnpm build` / `pnpm preview`, not in `pnpm dev`.

When a new deploy is out, `src/components/update-prompt.tsx` shows a bar with
**Reload** and **Later**; the new version only takes over on Reload. The app
also checks for a new deploy every hour while it stays open.

Icons live in `public/` (`pwa-192x192.png`, `pwa-512x512.png`,
`maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`) and match the
tomato "S" tile in `favicon.svg`.

## Adding a game

1. **Store:** add `src/stores/<game>-store.ts`. Create it with `createGameStore` (pick a new
   `scoreboard-<game>-games` key, version 1) and add players with `newPlayer`. Keep the scoring
   rules as plain functions in the same file, and cover them in `<game>-store.test.ts`.
2. **Pages:** add `src/routes/<game>/list.tsx` (render `SavedGamesList` with the game's status
   badges) and `src/routes/<game>/details.tsx` (start with `GameNotFound` and `BackLink`).
3. **Register it:** add one entry to `GAMES` in `src/lib/games.tsx`. Its route, Games menu item
   and home card appear from that, and its pages load only when opened.
4. Add its storage key to `src/stores/storage-keys.test.ts`.

Never rename a store's storage key. When a saved game's shape changes, bump the store's version
and add a `migrate` step (see `nertz-store.ts`).
