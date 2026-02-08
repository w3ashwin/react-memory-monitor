import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Tree } from "./tree.jsx";
import type { Snapshot } from "@react-memory-monitor/core";

const snapshot: Snapshot = {
  tree: {
    nodes: {
      root: {
        id: "root",
        displayName: "App",
        type: "component",
        parentId: null,
        childIds: ["child1"],
      },
      child1: {
        id: "child1",
        displayName: "Child",
        type: "component",
        parentId: "root",
        childIds: [],
      },
    },
  },
  state: { stateByNode: {}, storeStateByStoreId: {} },
};

describe("Tree", () => {
  it("renders no snapshot message when snapshot is null", () => {
    render(
      <Tree snapshot={null} selectedNodeId={null} onSelectNode={() => {}} />
    );
    expect(screen.getByText(/No snapshot/)).toBeTruthy();
  });

  it("renders node hierarchy", () => {
    render(
      <Tree
        snapshot={snapshot}
        selectedNodeId={null}
        onSelectNode={() => {}}
      />
    );
    expect(screen.getByText("App")).toBeTruthy();
    expect(screen.getByText("Child")).toBeTruthy();
  });

  it("calls onSelectNode when node is clicked", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Tree
        snapshot={snapshot}
        selectedNodeId={null}
        onSelectNode={onSelect}
      />
    );
    const childTreeitem = container.querySelector('[role="treeitem"]:last-of-type');
    expect(childTreeitem).toBeTruthy();
    (childTreeitem as HTMLElement).click();
    expect(onSelect).toHaveBeenCalledWith("child1");
  });
});
