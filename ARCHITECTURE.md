# Architecture

## Data flow

1. **Collector** (core): Central registry. Receives `registerNode`, `setState`, `setStoreState` from the React package and store adapters. Builds a single snapshot (tree + state). Batches updates and notifies subscribers (e.g. GUI) on next tick.

2. **Snapshot**: Immutable copy of tree (nodes with id, displayName, type, parentId, childIds) and state (stateByNode, storeStateByStoreId). Created by `createSnapshot()` on each emit.

3. **React package**: 
   - `MemoryMonitorProvider` registers the root node and provides node context.
   - `TrackedNode` registers child nodes and provides their id to descendants.
   - `useMonitorState` / `useMonitorReducer` delegate to React and report state to the collector; they also register setters for the state inspector (edit/clear from GUI).
   - `initMemoryMonitor()` creates the global collector and attaches it to `window.__REACT_MEMORY_MONITOR__` (getSnapshot, subscribe, setState, setStoreState).

4. **GUI**: Reads snapshot via `useSnapshot()` (subscribes to `window.__REACT_MEMORY_MONITOR__`). Renders Tree and StateBlocks. State inspector calls `setState`/`setStoreState` on the global channel to push edits back to the app.

5. **Stores**: Adapters (e.g. Redux) implement subscribe + getState; optionally setState/dispatch for inspector. Registered in init.

## Snapshot shape

- `tree.nodes`: Record<NodeId, TreeNode>
- `state.stateByNode`: Record<NodeId, Record<string, unknown>>
- `state.storeStateByStoreId`: Record<StoreId, unknown>

## State inspector

- Collector holds a `setters` Map: key `nodeId:stateKey` → function(value).
- React hooks register their setState/dispatch in useLayoutEffect.
- GUI calls `window.__REACT_MEMORY_MONITOR__.setState(nodeId, stateKey, value)` → collector invokes the setter and updates snapshot.
