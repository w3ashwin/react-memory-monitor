---
name: React Memory Monitor
overview: Build an open-source React state visualization tool that captures useState, useReducer, Context, and external stores (Redux + pluggable adapters), exposes a hierarchy (provider → children with state blocks), and ships with Sentry-style init plus optional Babel plugin for zero-import prod support.
todos:
  - id: state-inspector
    content: "State inspector: wire displayed state to actual state — edit or clear state from GUI (collector setState/setStoreState + React setters / store dispatch)"
    status: pending
isProject: false
---

# React Memory Monitor – Implementation Plan

## Goals

- **Capture**: All React state (useState, useReducer, Context) and at least Redux in v1, with a pluggable store-adapter API.
- **Hierarchy**: Tree of components/context providers with state attached per node (e.g. TestContextProvider → a, b; Test1Comp → c, d; Test2Comp → e, f).
- **GUI**: Blocks per state (name + JSON), tree view showing who can access what.
- **Integration**: Sentry-like init; works in prod via instrumented hooks (and optional Babel plugin so users don’t have to change imports).

---

## Architecture

```mermaid
flowchart LR
  subgraph app [Host React App]
    Provider[MemoryMonitorProvider]
    Hooks[useState / useReducer from lib]
    Store[Redux etc]
  end
  subgraph core [react-memory-monitor]
    Collector[State collector]
    Snapshot[Snapshot store]
    Adapters[Store adapters]
  end
  subgraph gui [GUI]
    Tree[Component tree]
    Blocks[State blocks]
  end
  Hooks --> Collector
  Store --> Adapters --> Collector
  Provider --> Collector
  Collector --> Snapshot
  Snapshot --> GUI
```



- **Collector**: Central registry that receives updates from instrumented hooks, context providers, and store adapters. Builds a single “snapshot” (tree + keyed state).
- **Snapshot**: Normalized shape: tree nodes (id, displayName, type: 'component' | 'context', parentId, childIds) + state map (nodeId → { stateKey: value }).
- **GUI**: Reads snapshot (same tab or iframe); tree view + state blocks; no direct dependency on the host app’s React.

---

## 1. Repo structure (monorepo, contributable)

- **packages/core** – Collector, snapshot types, tree building, no React dependency (or minimal).
- **packages/react** – React integration: instrumented `useState` / `useReducer`, `MemoryMonitorProvider`, context hierarchy tracking, Sentry-style `init()`.
- **packages/stores** – Store adapters: `createReduxAdapter(store)`, and a small adapter interface so others can add Zustand/Jotai later.
- **packages/gui** – Standalone UI (React): tree + state blocks, subscribes to snapshot (e.g. via `window.__REACT_MEMORY_MONITOR__` or event bus).
- **packages/babel-plugin** – Optional: replace `useState`/`useReducer` imports from `'react'` with `'@react-memory-monitor/react'` so no manual import changes.
- **apps/demo** – Minimal CRA/Vite app with Provider, mixed state, Redux, and the GUI mounted (e.g. floating panel or route).

Use a single version and changelog; npm workspaces or pnpm; CI (lint, typecheck, test), CONTRIBUTING.md, and CODE_OF_CONDUCT.md for reliability and contributions.

---

## 2. State capture (instrumented hooks, dev + prod)

- **Custom hooks**: Implement `useState` and `useReducer` that delegate to real React and push updates to the collector (component id, hook index or stable id, value). Component id comes from a “current component” context set by the provider (see below).
- **Provider / hierarchy**: Wrap the app in `<MemoryMonitorProvider>`. The provider:
  - Renders a “tracking” wrapper that uses React’s component stack or a simple “layer” context to assign a stable id and display name to each subtree (e.g. by wrapping children in a thin component that reads `type.displayName` or `type.name` and registers with the collector).
  - For **Context**: Detect `Context.Provider` in the tree. Options: (a) require users to use a small wrapper like `<TrackedContext.Provider>` that we supply, or (b) in dev only, try to infer from fiber (optional, document as experimental). For v1, (a) is more reliable: we export a helper that wraps `Context.Provider` and registers the provider node and its value with the collector.
- **Hook identity**: Use a combination of (componentId, hookIndex) so we don’t rely on source maps. Hook order is stable per component.

**Init (Sentry-style)**:

```ts
import { initMemoryMonitor } from '@react-memory-monitor/react';

initMemoryMonitor({ enabled: true });

// Then wrap root:
<MemoryMonitorProvider>
  <App />
</MemoryMonitorProvider>
```

Optional: `initMemoryMonitor({ storeAdapters: [createReduxAdapter(store)] })`.

---

## 3. Snapshot shape and collector API

- **Tree**: `{ nodes: Record<NodeId, { displayName, type: 'component'|'context', parentId | null, childIds }> }`.
- **State**: `{ stateByNode: Record<NodeId, Record<string, unknown>> }` (and optionally `storeStateByStoreId` for Redux etc.).
- **Collector**: `registerNode(id, parentId, displayName, type)`, `setState(nodeId, stateKey, value)`, `setStoreState(storeId, state)`. Debounce or batch updates before emitting to GUI (e.g. once per tick).

---

## 4. Store adapters (Redux + pluggable)

- **Interface** (in core): `StoreAdapter { id: string; subscribe(cb: () => void): () => void; getState(): unknown }`.
- **Redux**: `createReduxAdapter(store: Store): StoreAdapter` using `store.subscribe` and `store.getState()`.
- **Registration**: `initMemoryMonitor({ storeAdapters: [...] })` or `registerStoreAdapter(adapter)` on the provider. Collector merges store state into snapshot under a dedicated “stores” section so GUI can show “Redux root” as a separate block or subtree.

---

## 5. GUI

- **Data source**: Snapshot read from a shared channel (e.g. `window.__REACT_MEMORY_MONITOR__.getSnapshot()` + subscribe for updates). Core emits after each batch.
- **Tree view**: Recursive list: each node shows displayName; expand/collapse; highlight context providers (e.g. “TestContext”).
- **State blocks**: For the selected node (or “all”), show one block per state key (e.g. `data`, `a`, `b`) with pretty-printed JSON. When the JSON payload is large (e.g. above a line or size threshold), render the content in a virtualized list using **react-window** so only visible lines are in the DOM (e.g. `VariableSizeList` keyed by line, or a single scrollable block with estimated line height). Prefer a “large payload” threshold (e.g. stringified length or line count) to switch to virtualized view.
- **State inspector (edit/clear)**: Wire the displayed state to the actual app state so users can **edit** or **clear** state from the GUI. Requires (1) collector/core to expose `setState(nodeId, stateKey, value)` and `setStoreState(storeId, path, value)` that both update the snapshot and push updates to the app (see §5.1 below); (2) GUI to allow editing the JSON (e.g. textarea or key-level editors) and “Clear” action, then call the collector’s set API. Implement as a post–read-only-MVP todo.
- **Hierarchy semantics**: Same tree already encodes “who can access what” (parent state is “above”; context state is on the provider node and conceptually available to descendants). Optional: add a small “accessible by” section per node listing descendant node ids for clarity.

Tech: React, minimal UI (e.g. Tailwind or plain CSS), no heavy design system; **react-window** for virtualized state JSON. Package as a component that can be rendered inside the host app (e.g. `<MemoryMonitorPanel />`) or in a separate dev route/iframe.

### 5.1 State inspector – wiring GUI edits to real state

- **React state**: Instrumented hooks must register a “setter” with the collector (e.g. the real `setState` / `dispatch`), keyed by (nodeId, stateKey). Collector’s `setState(nodeId, stateKey, value)` then (1) updates snapshot and (2) invokes the registered setter so the app re-renders with the new value. Setters are stored in the react package (not in core) and invoked from a channel the GUI can call (e.g. `window.__REACT_MEMORY_MONITOR__.setState(...)`).
- **Stores (e.g. Redux)**: Adapter interface extends with `dispatch(action)` or `setState(path, value)` if the store supports it; Redux adapter implements dispatch so GUI can dispatch actions or a special “replace state” action. Alternatively, “Clear” maps to a known action or store API.
- **GUI**: Edit mode (inline textarea or key-level) with “Apply” and “Clear”; on Apply, validate JSON (for React state) then call the set API; show success/error feedback.

---

## 6. Babel plugin (optional, zero-import prod)

- **Scope**: Replace imports of `useState` and `useReducer` from `'react'` with re-exports from `@react-memory-monitor/react` (so our wrappers run without the user changing code).
- **Config**: `babel-plugin-react-memory-monitor` with options like `{ enabled: process.env.NODE_ENV === 'development' }` so prod can opt in explicitly.

---

## 7. Testing and coverage

### 7.1 Test pyramid and tooling

- **Runner**: Vitest (fast, ESM, workspaces-friendly).
- **React components**: `@testing-library/react` + `@testing-library/user-event`.
- **Coverage**: `v8` (or `istanbul`) via Vitest; enforce minimum thresholds in CI.

### 7.2 Coverage targets (enforced in CI)


| Package          | Statements | Branches | Functions | Lines | Notes                   |
| ---------------- | ---------- | -------- | --------- | ----- | ----------------------- |
| **core**         | ≥ 90%      | ≥ 85%    | ≥ 90%     | ≥ 90% | Critical path; no React |
| **react**        | ≥ 85%      | ≥ 80%    | ≥ 85%     | ≥ 85% | Hooks + provider        |
| **stores**       | ≥ 90%      | ≥ 85%    | ≥ 90%     | ≥ 90% | Adapter + Redux         |
| **gui**          | ≥ 80%      | ≥ 75%    | ≥ 80%     | ≥ 80% | Tree + state blocks     |
| **babel-plugin** | ≥ 85%      | ≥ 80%    | ≥ 85%     | ≥ 85% | Transform logic         |


Exclude from coverage: demo app (manual/e2e only), type-only files, and index re-exports if they are trivial.

### 7.3 Test cases by package

**packages/core**

- **Collector**: `registerNode` adds/updates node and parent childIds; `setState` updates stateByNode and notifies subscribers; `setStoreState` updates store state; multiple nodes form correct tree; unregister/cleanup (if supported) removes node and state; debounce/batch only emits once per tick for multiple setState calls.
- **Snapshot**: Shape of getSnapshot() matches types; immutable or copy-on-write semantics if documented.
- **Types**: No runtime tests; ensure exported types are used in tests so TS catches breaks.

**packages/react**

- **Hooks**: `useState` initial and updated value reported to collector; `useReducer` state and dispatch identity; hook index stable across re-renders; no report when disabled via init; component id from context is correct.
- **Provider**: Registers root node; children get unique node ids and correct parentId; unmount cleans up nodes (if implemented); context value (current node id) updates as tree is traversed.
- **TrackedContext (or context helper)**: Provider node registered with type 'context'; value passed to collector on mount/update.
- **init**: `initMemoryMonitor({ enabled: false })` prevents collector updates; `storeAdapters` passed to collector.

**packages/stores**

- **StoreAdapter interface**: Mock adapter (subscribe + getState) is accepted by collector and state appears in snapshot.
- **Redux adapter**: `createReduxAdapter(store)` returns adapter; subscribe fires on dispatch; getState() returns current store state; unsubscribe stops updates.

**packages/gui**

- **useSnapshot**: Returns current snapshot; updates when collector emits; no updates after unmount.
- **Tree**: Renders nodes in hierarchy; expand/collapse toggles; selected node highlights; context nodes visually distinct (e.g. badge or icon).
- **State blocks**: Renders key + JSON for selected node; handles circular refs or non-JSON-serializable (e.g. show placeholder or stringify error); empty state when no state; **large JSON** uses react-window (e.g. VariableSizeList by line) so only visible content is rendered.

**packages/babel-plugin**

- **Transform**: Import `useState` from 'react' → replaced with import from monitor package; `useReducer` same; other 'react' imports unchanged; `React.useState` call unchanged (only import replacement); with `enabled: false` no transform.

**apps/demo (integration)**

- **E2E or integration**: Render app with Provider + components using useState/useReducer + one context + Redux; open GUI (or trigger snapshot); assert tree contains expected component names and context; assert state blocks show correct keys and values for at least one component and Redux root. Prefer Playwright or Cypress for true E2E; or React Testing Library full app render + `window.__REACT_MEMORY_MONITOR__.getSnapshot()` for lighter integration.

### 7.4 CI and local

- **Scripts**: `pnpm test` (all packages), `pnpm test:coverage` (with coverage); each package can have `test` in its package.json delegating to root or local Vitest config.
- **CI**: On PR and main: `pnpm test:coverage`; fail if any package is below its coverage threshold; lint and typecheck must pass.
- **CONTRIBUTING.md**: Document how to run tests, add tests for new adapters, and coverage expectations.

### 7.5 Where tests live

- **Co-located**: `*.test.ts` / `*.test.tsx` next to source (e.g. `collector.test.ts` next to `collector.ts`), or
- **Centralized**: `packages/<pkg>/tests/` or `packages/<pkg>/__tests__/` with mirrors of `src/` structure.

Choose one convention and stick to it; co-located is often easier for contributions.

---

## 8. Reliability and open-source readiness

- **Docs**: README (quick start, init, Provider, store adapters, Babel plugin), ARCHITECTURE.md (data flow, snapshot format), CONTRIBUTING.md (how to add a store adapter, run tests, coverage).
- **Types**: Full TypeScript for core, react, stores, gui; export public API types.
- **Versioning**: Single major version across packages; breaking changes documented.

---

## 9. File-level sketch


| Area                      | Key files                                                                                                                                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **packages/core**         | `src/collector.ts`, `src/snapshot.ts`, `src/types.ts`; tests: `collector.test.ts`, etc.                                                                                                                                       |
| **packages/react**        | `src/provider.tsx`, `src/hooks.ts`, `src/context-tracker.ts`, `src/init.ts`; tests: `hooks.test.ts`, `provider.test.tsx`                                                                                                      |
| **packages/stores**       | `src/redux.ts`, `src/types.ts`; tests: `redux.test.ts`, `adapter-interface.test.ts`                                                                                                                                           |
| **packages/gui**          | `src/panel.tsx`, `src/tree.tsx`, `src/state-blocks.tsx` (react-window for large JSON), `src/use-snapshot.ts`, `src/state-inspector.tsx` (edit/clear); tests: `tree.test.tsx`, `use-snapshot.test.ts`, `state-blocks.test.tsx` |
| **packages/babel-plugin** | `src/index.ts`; tests: `index.test.ts` (transform snapshots)                                                                                                                                                                  |
| **apps/demo**             | App + integration/e2e tests (e.g. `demo.integration.test.tsx` or e2e suite)                                                                                                                                                   |


---

## 10. Out of scope for v1

- Time-travel or history.
- React Native (same adapter idea could apply later).
- Automatic Context detection without a wrapper (no fiber introspection in v1 for prod-safe path).

---

## 11. Implementation order

1. **Core**: Types, snapshot shape, collector (registerNode, setState, subscribe); **unit tests + coverage** for collector and snapshot.
2. **React**: Provider, instrumented useState/useReducer, init(); **unit tests** for hooks and provider.
3. **GUI**: useSnapshot, tree view, state blocks, mount in demo app; **tests** for useSnapshot and tree/state-blocks.
4. **Stores**: Adapter interface, Redux adapter, wire into init and collector; **tests** for adapter and Redux.
5. **Context**: TrackedContext helper and tree nodes; **tests** for context registration.
6. **Babel plugin**: Transform + **transform tests** (snapshot or assert output AST/string).
7. **GUI (large state)**: Use **react-window** in state blocks when JSON is large (e.g. by line count or string length); only render visible lines.
8. **State inspector**: Wire displayed state to actual state — collector/store setter registration, `setState`/`setStoreState` from GUI, edit/clear UI and validation (see §5.1).
9. **CI**: Vitest config with coverage thresholds per package; `pnpm test:coverage`; **integration test** in demo app.
10. **Polish**: CONTRIBUTING (incl. test/coverage), ARCHITECTURE.md.

