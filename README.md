# Scoreboard

React + TypeScript app built with:

- [Vite](https://vite.dev) — dev server and bundler
- [React Router](https://reactrouter.com) — routing (declarative mode, `<BrowserRouter>` + `<Routes>`)
- [Tailwind CSS v4](https://tailwindcss.com) — styling via `@tailwindcss/vite`
- [shadcn/ui](https://ui.shadcn.com) — components (Base UI, `base-nova` style)
- [Zustand](https://zustand.docs.pmnd.rs) — client state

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
