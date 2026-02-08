# React Memory Monitor

Visualize and inspect React state (`useState`, `useReducer`, Context) and external stores (e.g. Redux) in a tree with state blocks. Edit or clear state from the GUI.

## Install

```bash
npm install @react-memory-monitor/react @react-memory-monitor/gui
# or
pnpm add @react-memory-monitor/react @react-memory-monitor/gui
# or
yarn add @react-memory-monitor/react @react-memory-monitor/gui
```

Optional (for Redux or Babel):

```bash
npm install @react-memory-monitor/stores    # Redux adapter
npm install -D babel-plugin-react-memory-monitor   # optional: auto-replace useState/useReducer
```

## Setup

### 1. Initialize and wrap your app

Call `initMemoryMonitor` once (e.g. in your entry file) and wrap your app with `MemoryMonitorProvider` and `TrackedNode`. Mount the panel where you want it (e.g. floating or on a route).

```tsx
// main.tsx or App.tsx
import { initMemoryMonitor, MemoryMonitorProvider, TrackedNode } from "@react-memory-monitor/react";
import { MemoryMonitorPanel } from "@react-memory-monitor/gui";

initMemoryMonitor({ enabled: true });

function App() {
  return (
    <MemoryMonitorProvider>
      <TrackedNode displayName="App">
        <YourApp />
        <MemoryMonitorPanel />   {/* floating panel, or render on /debug route */}
      </TrackedNode>
    </MemoryMonitorProvider>
  );
}
```

### 2. Use the monitor hooks instead of React’s

Use `useMonitorState` and `useMonitorReducer` from `@react-memory-monitor/react` instead of `useState` and `useReducer` from `react` so state is captured. Wrap any subtree you want as a node in the tree with `<TrackedNode displayName="MyComponent">`.

```tsx
import { useMonitorState, TrackedNode } from "@react-memory-monitor/react";

function Counter() {
  const [n, setN] = useMonitorState(0);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}

function Dashboard() {
  return (
    <TrackedNode displayName="Dashboard">
      <Counter />
      {/* ... */}
    </TrackedNode>
  );
}
```

The GUI shows a tree of nodes (by `displayName`) and their state. You can expand/collapse nodes and edit or clear state from the panel.

### Disable in production

```tsx
initMemoryMonitor({ enabled: process.env.NODE_ENV === "development" });
```

## Redux

Install the stores package and pass a Redux adapter when initializing:

```tsx
import { initMemoryMonitor } from "@react-memory-monitor/react";
import { createReduxAdapter } from "@react-memory-monitor/stores";

const store = createStore(rootReducer);

initMemoryMonitor({
  enabled: true,
  storeAdapters: [createReduxAdapter(store)],
});
```

Redux state appears in the snapshot and in the GUI (e.g. under a “stores” section). If the adapter supports it, you can edit or clear store state from the panel.

## Context

To show Context providers and their values in the tree, use the provided helper instead of raw `Context.Provider`:

```tsx
import { createTrackedContext, useTrackedContext } from "@react-memory-monitor/react";

const MyContext = createTrackedContext("MyContext", defaultValue);

function App() {
  return (
    <MyContext.Provider value={...}>
      <Children />
    </MyContext.Provider>
  );
}
```

Consumers use `useTrackedContext(MyContext)` instead of `useContext(MyContext)` so the value is tracked.

## Babel plugin (optional)

To avoid changing imports manually, use the Babel plugin to replace `useState`/`useReducer` from `react` with the monitor hooks:

```json
// .babelrc or babel.config.js
{
  "plugins": [["babel-plugin-react-memory-monitor", { "enabled": true }]]
}
```

Typically enable only in development (e.g. `enabled: process.env.NODE_ENV === "development"`).

## API overview

| Package | What you use |
|--------|----------------|
| `@react-memory-monitor/react` | `initMemoryMonitor`, `MemoryMonitorProvider`, `TrackedNode`, `useMonitorState`, `useMonitorReducer`, `createTrackedContext`, `useTrackedContext` |
| `@react-memory-monitor/gui` | `MemoryMonitorPanel` (tree + state blocks + state inspector) |
| `@react-memory-monitor/stores` | `createReduxAdapter(store)` |
| `babel-plugin-react-memory-monitor` | Babel plugin (optional) |

---

For development setup, adding store adapters, and contributing, see [CONTRIBUTION-GUIDE.md](CONTRIBUTION-GUIDE.md).
