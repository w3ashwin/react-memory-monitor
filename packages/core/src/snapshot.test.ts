import { describe, it, expect } from "vitest";
import { createSnapshot } from "./snapshot.js";
import type { SnapshotState, SnapshotTree } from "./types.js";

describe("createSnapshot", () => {
  it("returns snapshot with copied tree and state", () => {
    const tree: SnapshotTree = {
      nodes: {
        a: {
          id: "a",
          displayName: "A",
          type: "component",
          parentId: null,
          childIds: ["b"],
        },
        b: {
          id: "b",
          displayName: "B",
          type: "component",
          parentId: "a",
          childIds: [],
        },
      },
    };
    const state: SnapshotState = {
      stateByNode: { a: { count: 1 }, b: { name: "x" } },
      storeStateByStoreId: {},
    };
    const snap = createSnapshot(tree, state);
    expect(snap.tree.nodes).not.toBe(tree.nodes);
    expect(snap.tree.nodes.a).toEqual(tree.nodes.a);
    expect(snap.tree.nodes.a.childIds).not.toBe(tree.nodes.a.childIds);
    expect(snap.state.stateByNode).not.toBe(state.stateByNode);
    expect(snap.state.stateByNode.a).toEqual({ count: 1 });
  });

  it("snapshot shape matches types", () => {
    const tree: SnapshotTree = { nodes: {} };
    const state: SnapshotState = { stateByNode: {}, storeStateByStoreId: { s: {} } };
    const snap = createSnapshot(tree, state);
    expect(snap).toHaveProperty("tree");
    expect(snap).toHaveProperty("state");
    expect(snap.tree).toHaveProperty("nodes");
    expect(snap.state).toHaveProperty("stateByNode");
    expect(snap.state).toHaveProperty("storeStateByStoreId");
    expect(snap.state.storeStateByStoreId.s).toEqual({});
  });
});
