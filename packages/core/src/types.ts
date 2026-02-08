/**
 * Node identifier (opaque string).
 */
export type NodeId = string;

/**
 * Store identifier (e.g. "redux" or custom id from adapter).
 */
export type StoreId = string;

export const NODE_TYPE_COMPONENT = "component" as const;
export const NODE_TYPE_CONTEXT = "context" as const;

export type NodeType = typeof NODE_TYPE_COMPONENT | typeof NODE_TYPE_CONTEXT;

export interface TreeNode {
  id: NodeId;
  displayName: string;
  type: NodeType;
  parentId: NodeId | null;
  childIds: NodeId[];
}

export interface SnapshotTree {
  nodes: Record<NodeId, TreeNode>;
}

export interface SnapshotState {
  stateByNode: Record<NodeId, Record<string, unknown>>;
  storeStateByStoreId: Record<StoreId, unknown>;
}

export interface Snapshot {
  tree: SnapshotTree;
  state: SnapshotState;
}

export type SnapshotListener = (snapshot: Snapshot) => void;

/**
 * Store adapter: subscribe to changes and read state.
 * Optional setState/dispatch for state inspector (edit/clear).
 */
export interface StoreAdapter {
  id: StoreId;
  subscribe(cb: () => void): () => void;
  getState(): unknown;
  /** Optional: for state inspector - replace entire store state or dispatch action */
  setState?(value: unknown): void;
  dispatch?(action: unknown): void;
}

/**
 * Setter registered by React package for a (nodeId, stateKey).
 * Called when GUI applies an edit.
 */
export type StateSetter = (value: unknown) => void;
