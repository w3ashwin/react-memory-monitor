import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StateBlocks } from "./state-blocks.jsx";
import type { Snapshot } from "@react-memory-monitor/core";

const snapshot: Snapshot = {
  tree: { nodes: {} },
  state: {
    stateByNode: {
      n1: { count: 42, name: "test" },
    },
    storeStateByStoreId: {},
  },
};

describe("StateBlocks", () => {
  it("shows no snapshot when snapshot is null", () => {
    render(<StateBlocks snapshot={null} selectedNodeId={null} />);
    expect(screen.getByText("No snapshot")).toBeTruthy();
  });

  it("shows select node message when no node selected", () => {
    render(<StateBlocks snapshot={snapshot} selectedNodeId={null} />);
    expect(screen.getByText(/Select a node/)).toBeTruthy();
  });

  it("shows state keys and values for selected node", () => {
    render(<StateBlocks snapshot={snapshot} selectedNodeId="n1" />);
    expect(screen.getByText("count")).toBeTruthy();
    expect(screen.getByText("name")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
  });

  it("shows no state message when node has no state", () => {
    const empty: Snapshot = {
      tree: { nodes: {} },
      state: { stateByNode: { n2: {} }, storeStateByStoreId: {} },
    };
    render(<StateBlocks snapshot={empty} selectedNodeId="n2" />);
    expect(screen.getByText(/No state for this node/)).toBeTruthy();
  });
});
