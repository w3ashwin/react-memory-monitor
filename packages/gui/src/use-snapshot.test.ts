import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useSnapshot } from "./use-snapshot.js";
import type { Snapshot } from "@react-memory-monitor/core";

describe("useSnapshot", () => {
  const mockSnapshot: Snapshot = {
    tree: { nodes: { n1: { id: "n1", displayName: "A", type: "component", parentId: null, childIds: [] } } },
    state: { stateByNode: {}, storeStateByStoreId: {} },
  };

  beforeEach(() => {
    const unsub = vi.fn();
    (window as unknown as { __REACT_MEMORY_MONITOR__?: unknown }).__REACT_MEMORY_MONITOR__ = {
      getSnapshot: () => mockSnapshot,
      subscribe: () => unsub,
    };
  });

  afterEach(() => {
    delete (window as unknown as { __REACT_MEMORY_MONITOR__?: unknown }).__REACT_MEMORY_MONITOR__;
  });

  it("returns current snapshot when channel exists", () => {
    const { result } = renderHook(() => useSnapshot());
    expect(result.current).not.toBeNull();
    expect(result.current?.tree.nodes.n1).toEqual(mockSnapshot.tree.nodes.n1);
  });

  it("returns null when channel is missing", () => {
    delete (window as unknown as { __REACT_MEMORY_MONITOR__?: unknown }).__REACT_MEMORY_MONITOR__;
    const { result } = renderHook(() => useSnapshot());
    expect(result.current).toBeNull();
  });

  it("unsubscribes on unmount", async () => {
    const unsub = vi.fn();
    (window as unknown as { __REACT_MEMORY_MONITOR__?: unknown }).__REACT_MEMORY_MONITOR__ = {
      getSnapshot: () => mockSnapshot,
      subscribe: () => unsub,
    };
    const { unmount } = renderHook(() => useSnapshot());
    await new Promise((r) => setTimeout(r, 0));
    unmount();
    expect(unsub).toHaveBeenCalled();
  });
});
