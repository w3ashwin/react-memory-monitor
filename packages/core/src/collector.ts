import type { NodeId, Snapshot, SnapshotListener, StoreAdapter, StoreId } from "./types.js";
import type { TreeNode } from "./types.js";
import { createSnapshot } from "./snapshot.js";

const NODE_TYPE_COMPONENT = "component" as const;
const NODE_TYPE_CONTEXT = "context" as const;

interface MutableTree {
  nodes: Record<NodeId, TreeNode>;
}

interface MutableState {
  stateByNode: Record<NodeId, Record<string, unknown>>;
  storeStateByStoreId: Record<StoreId, unknown>;
}

/** Key: "nodeId:stateKey" -> setter to push value back to React */
export type SetterRegistry = Map<string, (value: unknown) => void>;

export interface CollectorOptions {
  /** Debounce ms before emitting snapshot (default 0 = next tick) */
  debounceMs?: number;
}

export class Collector {
  private tree: MutableTree = { nodes: {} };
  private state: MutableState = {
    stateByNode: {},
    storeStateByStoreId: {},
  };
  private listeners = new Set<SnapshotListener>();
  private storeAdapters = new Map<StoreId, { adapter: StoreAdapter; unsub: () => void }>();
  private pendingEmit: ReturnType<typeof setTimeout> | null = null;
  private debounceMs: number;
  /** React package registers setters here; collector invokes on setState from GUI */
  public readonly setters: SetterRegistry = new Map();

  constructor(options: CollectorOptions = {}) {
    this.debounceMs = options.debounceMs ?? 0;
  }

  registerNode(
    id: NodeId,
    parentId: NodeId | null,
    displayName: string,
    type: "component" | "context"
  ): void {
    const existing = this.tree.nodes[id];
    const node: TreeNode = {
      id,
      displayName,
      type: type === "context" ? NODE_TYPE_CONTEXT : NODE_TYPE_COMPONENT,
      parentId,
      childIds: existing?.childIds ?? [],
    };
    this.tree.nodes[id] = node;

    if (parentId !== null) {
      const parent = this.tree.nodes[parentId];
      if (parent && !parent.childIds.includes(id)) {
        parent.childIds = [...parent.childIds, id];
      }
    }

    this.scheduleEmit();
  }

  unregisterNode(id: NodeId): void {
    const node = this.tree.nodes[id];
    if (!node) return;

    if (node.parentId !== null) {
      const parent = this.tree.nodes[node.parentId];
      if (parent) {
        parent.childIds = parent.childIds.filter((c) => c !== id);
      }
    }
    delete this.tree.nodes[id];
    delete this.state.stateByNode[id];
    for (const key of this.setters.keys()) {
      if (key.startsWith(`${id}:`)) this.setters.delete(key);
    }
    this.scheduleEmit();
  }

  setState(nodeId: NodeId, stateKey: string, value: unknown): void {
    if (!this.state.stateByNode[nodeId]) {
      this.state.stateByNode[nodeId] = {};
    }
    this.state.stateByNode[nodeId][stateKey] = value;
    this.scheduleEmit();
  }

  /**
   * Apply state from GUI (state inspector). Updates snapshot and invokes registered setter if any.
   */
  applyState(nodeId: NodeId, stateKey: string, value: unknown): void {
    const key = `${nodeId}:${stateKey}`;
    const setter = this.setters.get(key);
    if (setter) {
      try {
        setter(value);
      } catch (e) {
        console.warn("[react-memory-monitor] applyState setter failed:", e);
      }
    }
    this.setState(nodeId, stateKey, value);
  }

  setStoreState(storeId: StoreId, state: unknown): void {
    this.state.storeStateByStoreId[storeId] = state;
    this.scheduleEmit();
  }

  /**
   * Apply store state from GUI (e.g. replace state or dispatch). Uses adapter.setState or adapter.dispatch if available.
   */
  applyStoreState(storeId: StoreId, value: unknown): void {
    const entry = this.storeAdapters.get(storeId);
    if (entry?.adapter.setState) {
      try {
        entry.adapter.setState!(value);
      } catch (e) {
        console.warn("[react-memory-monitor] applyStoreState failed:", e);
      }
    }
    this.setStoreState(storeId, value);
  }

  registerStoreAdapter(adapter: StoreAdapter): void {
    if (this.storeAdapters.has(adapter.id)) return;
    const unsub = adapter.subscribe(() => {
      this.setStoreState(adapter.id, adapter.getState());
    });
    this.storeAdapters.set(adapter.id, { adapter, unsub });
    this.setStoreState(adapter.id, adapter.getState());
  }

  unregisterStoreAdapter(storeId: StoreId): void {
    const entry = this.storeAdapters.get(storeId);
    if (entry) {
      entry.unsub();
      this.storeAdapters.delete(storeId);
      delete this.state.storeStateByStoreId[storeId];
      this.scheduleEmit();
    }
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getSnapshot(): Snapshot {
    return createSnapshot(this.tree, this.state);
  }

  private scheduleEmit(): void {
    if (this.pendingEmit !== null) return;
    const run = () => {
      this.pendingEmit = null;
      this.emit();
    };
    if (this.debounceMs > 0) {
      this.pendingEmit = setTimeout(run, this.debounceMs);
    } else {
      this.pendingEmit = setTimeout(run, 0);
    }
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (e) {
        console.warn("[react-memory-monitor] listener error:", e);
      }
    }
  }
}
