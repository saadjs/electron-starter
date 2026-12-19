# Electron Starter

## Verification

Run `pnpm check` before editing. Before finishing, run it again, run `pnpm e2e`, and review light and dark screenshots in `e2e/output/`. Add an `e2e/smoke.mjs` step for every user-visible feature. The renderer must not log errors.

## Features

Group code in `src/features/<name>/`. Don't import process-specific files across process boundaries. Use [Notes](src/features/notes) for a full example and [Worker](src/features/primes) for background tasks.

- `contract.ts`: Zod schemas and `method()`/`event()` descriptors only. Use `<feature>.<verb>` IDs. Validate requests in main and responses in the renderer.
- `main.ts`: register IPC handlers in a plugin and add it to `src/main/index.ts` before `windowPlugin`.
- `worker.ts`: define `task(method, run)`, register it in `src/worker/index.ts`, and invoke it from main with `worker.run(method, input, onProgress)`.
- `route.tsx`: set `staticData.title` and a loader; register the route in `src/renderer/app/router.tsx`. `staticData.nav` adds a sidebar item in route order; `placement: "bottom"` pins it below.
- `queries.ts`: put query options and mutation hooks here. Only these files call `call()` in the renderer. For events, use `ipc.emit()` in main and `subscribe()` in a renderer effect.
- Keep main-process logic (e.g. `store.ts`) unit-tested and renderer components in `.tsx` files.

Keep the renderer sandboxed and context-isolated, with Node integration off. Leave the preload unchanged; add capabilities through typed IPC.

## Plugins

Use `definePlugin({ name, inject, apply })` from `src/main/kernel.ts`. Declare dependencies in `inject` and access them with `ctx.use()`.

- Wrap external changes in `await ctx.effect(() => undo)`. Effects unwind in reverse order on unload, startup failure, or quit. Core or window startup failures are fatal; feature failures are isolated.
- Publish services with `await ctx.provide(name, service)` and augment `Services` in `@/main/kernel.ts` where the service is defined. Consumers unload before their provider undoes any effect, and reload on replacement. The newest provider wins; unloading it restores the previous one.
- Don't provide a service injected by the plugin or by a plugin whose loading led to it, including a parent. Use a separate service name to avoid cycles.

## Commands

- Expose user actions as commands in the feature's `commands.ts` and register them in `useContributedCommands` (`src/renderer/app/contributions.ts`). Sidebar routes get a navigation command automatically; set its default with `staticData.nav.keys`.
- Keep IDs stable: saved shortcuts use them. Use `kind: "action"` for actions and `kind: "result"` for Markdown output. `hidden: true` hides a command from the palette, not from key bindings.
- Use TanStack Hotkeys physical shortcuts like `Mod+[KeyN]` (`Mod` is ⌘ on macOS, Ctrl elsewhere). Require `Mod`, `Control`, `Alt`, or a function key; avoid system-menu chords. See `src/renderer/app/chords.ts` for reserved keys.
- Put command-controlled UI state in the URL or a store. Use `useShortcutLabel(id)` to display the user's current binding.

## Extensions

Extensions load at startup from the app's or user-data directory's `extensions/` folder. Each has an `extension.json` manifest and an ES module with `activate(api)`. See [hello](extensions/hello).

- Declare views and commands in the manifest. Prefix command IDs with the extension ID. Views render Markdown returned by commands; no extension code runs in the renderer.
- Each extension is a child plugin with its own utility process. Process isolation contains crashes and hangs, not hostile code: extensions have full Node access.
- Add contribution types in `src/features/extensions/manifest.ts`, expose them via `listExtensions`, and collect them in `src/renderer/app/contributions.ts`.

## Conventions

- No code comments, unused exports, or dead code.
- Parse external data with Zod at the boundary, not `typeof` or `Array.isArray`. No assertions except `as const`; no `unknown`, `any`, or `object` parameter or return types except errors named `cause`.
- Use inference or `satisfies` for fixed lookups, `Map` for arbitrary string keys. No `.filter().map()` chains or conditional object spreads.
- Use relative imports within a folder and `@/` across folders.
- Leave blank lines before returns and control flow, around multiline statements, and between top-level declarations.
- Test real code without module mocks; use `":memory:"` for SQLite tests.
- Use Base UI wrappers from `src/renderer/ui` and theme tokens from `src/renderer/styles.css` instead of raw colors.

## Check the result

Compare the two `pnpm check` runs. Report any failure that was already present separately from regressions, and identify any screenshots you could not review.
