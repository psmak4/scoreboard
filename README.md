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
```

## Layout

```
src/
  components/      app components (root-layout.tsx)
  components/ui/   shadcn components — add more with `pnpm dlx shadcn@latest add <name>`
  lib/utils.ts     `cn` class-name helper
  routes/          route components
  stores/          Zustand stores
  App.tsx          route definitions (`<Routes>`)
  main.tsx         entry point, wraps the app in `<BrowserRouter>`
```

Import from `src` with the `@/` alias, e.g. `import { Button } from '@/components/ui/button'`.
