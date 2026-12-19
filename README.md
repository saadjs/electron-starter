# Electron Starter

An Electron + React starter with typed IPC, SQLite, background tasks, encrypted secrets, and light/dark themes.

## Quick start

Requires Node 24+ and pnpm.

```bash
pnpm install
pnpm dev
```

- `pnpm build && pnpm start`: build and run the production app.
- `pnpm check`: format, lint, type check, and unit tests.
- `pnpm e2e`: smoke-test the built app; screenshots go to `e2e/output/`.

Open the command palette with ⌘K (Ctrl+K) and edit shortcuts with ⌘/ (Ctrl+/).

Set a command’s `keys` or a route’s `staticData.nav.keys` with [TanStack Hotkeys](https://tanstack.com/hotkeys/latest/docs/overview) syntax. For example, `Mod+[KeyN]` uses the physical N key with Command on macOS or Control elsewhere. Keep command IDs stable so saved shortcuts follow the command.

## What's included

| Stack                               | Out of the box                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| Electron                            | Sandboxed desktop window, background workers, and encrypted secrets via `safeStorage` |
| React                               | Renderer UI                                                                           |
| Base UI + Tailwind CSS              | Accessible UI primitives and system, light, and dark themes                           |
| clsx + tailwind-merge               | A `cn()` helper that resolves conflicting Tailwind classes                            |
| Phosphor Icons                      | App icons                                                                             |
| TanStack Router                     | Typed routes, loaders, and lazy screens                                               |
| TanStack Hotkeys                    | Command shortcuts, recording, and platform-specific labels                            |
| TanStack Query                      | Cached IPC queries and mutations                                                      |
| TanStack Virtual                    | Virtualized long lists                                                                |
| Zustand                             | UI state, including a persistent sidebar preference                                   |
| Zod                                 | Validation for IPC messages and stored data                                           |
| `node:sqlite`                       | Local storage, demonstrated by Notes                                                  |
| cmdk                                | Command palette and shortcut search                                                   |
| react-markdown + remark-gfm + Shiki | Markdown with tables, task lists, and highlighted code                                |
| electron-vite + Vite                | Hot reload and production builds                                                      |
| TypeScript                          | Type checking across processes                                                        |
| Oxlint + Oxfmt                      | Type-aware linting and formatting                                                     |
| Vitest + Playwright                 | Unit tests and smoke tests that drive the built Electron app                          |

See [AGENTS.md](AGENTS.md) for development conventions and [extensions/hello](extensions/hello) for a sample extension.

## License

[MIT](LICENSE)
