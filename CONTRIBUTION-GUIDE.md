# Contribution guide

How to work on the React Memory Monitor repo: build, test, and contribute.

## Development setup

- Node 18+
- pnpm recommended: `npm install -g pnpm`

```bash
pnpm install
pnpm run build    # build all packages (core, react, gui, stores, babel-plugin, demo)
pnpm test         # run all tests
pnpm test:coverage   # run tests with coverage (thresholds enforced per package)
pnpm run typecheck   # typecheck all packages
```

## Project structure

- **packages/core** – Collector, snapshot types (no React)
- **packages/react** – Provider, TrackedNode, useMonitorState/useMonitorReducer, init, createTrackedContext
- **packages/gui** – Panel, Tree, StateBlocks, StateInspector, useSnapshot
- **packages/stores** – Redux adapter, store adapter interface
- **packages/babel-plugin** – Optional import replacement for useState/useReducer
- **apps/demo** – Demo app with panel (Vite + React)

## Quick run (demo)

```bash
pnpm run build
cd apps/demo && pnpm dev
```

## Packages (for contributors)

| Package | Purpose |
|--------|--------|
| `@react-memory-monitor/core` | Collector, snapshot shape, types |
| `@react-memory-monitor/react` | Provider, TrackedNode, hooks, init |
| `@react-memory-monitor/gui` | Panel, Tree, StateBlocks, StateInspector |
| `@react-memory-monitor/stores` | Redux adapter |
| `babel-plugin-react-memory-monitor` | Import replacement |

## Tests and coverage

- Vitest. Co-located `*.test.ts` / `*.test.tsx` next to source.
- Coverage thresholds are set per package in `vitest.config.ts`. CI fails if below.
- Run from root: `pnpm test` or `pnpm test:coverage`; or from a package directory.
- Demo app has an integration test only; it is excluded from coverage thresholds.

## Adding a store adapter

1. Implement the `StoreAdapter` interface from `@react-memory-monitor/core`:
   - `id: string`
   - `subscribe(cb: () => void): () => void`
   - `getState(): unknown`
   - Optional: `setState?(value: unknown): void` or `dispatch?(action: unknown): void` for state inspector
2. Register via `initMemoryMonitor({ storeAdapters: [yourAdapter] })`.
3. Add tests in the relevant package.

## Code style

- TypeScript strict mode.
- Prefer minimal dependencies.

## Publishing to npm

See **[PUBLISHING.md](PUBLISHING.md)** for how to publish the packages to npm (account, access, publish order, versioning).

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) – Data flow, snapshot format, state inspector wiring.
