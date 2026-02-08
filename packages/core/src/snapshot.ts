import type { Snapshot, SnapshotState, SnapshotTree, TreeNode } from "./types.js";

/**
 * Build an immutable snapshot from current tree and state.
 * Caller (collector) holds mutable data; this returns a copy for subscribers.
 */
export function createSnapshot(
  tree: SnapshotTree,
  state: SnapshotState
): Snapshot {
  const nodesCopy: Record<string, TreeNode> = {};
  for (const [id, node] of Object.entries(tree.nodes)) {
    nodesCopy[id] = { ...node, childIds: [...node.childIds] };
  }
  const stateByNodeCopy: Record<string, Record<string, unknown>> = {};
  for (const [nodeId, map] of Object.entries(state.stateByNode)) {
    stateByNodeCopy[nodeId] = { ...map };
  }
  const storeStateByStoreIdCopy: Record<string, unknown> = {
    ...state.storeStateByStoreId,
  };
  return {
    tree: { nodes: nodesCopy },
    state: {
      stateByNode: stateByNodeCopy,
      storeStateByStoreId: storeStateByStoreIdCopy,
    },
  };
}
