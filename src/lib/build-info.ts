declare const __APP_VERSION__: string | undefined

/** This build's date and commit, filled in by Vite (see build-info.ts at the repo root). */
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev'
