import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { initMemoryMonitor, getCollector } from "./init.js";
import { MemoryMonitorProvider, TrackedNode } from "./provider.jsx";

beforeEach(() => {
  initMemoryMonitor();
});

describe("MemoryMonitorProvider", () => {
  it("registers root node", () => {
    render(
      <MemoryMonitorProvider>
        <span>app</span>
      </MemoryMonitorProvider>
    );
    const snap = getCollector()!.getSnapshot();
    const nodes = Object.values(snap.tree.nodes);
    expect(nodes.length).toBe(1);
    expect(nodes[0].displayName).toBe("Root");
    expect(nodes[0].parentId).toBeNull();
  });

  it("registers root with custom rootName", () => {
    render(
      <MemoryMonitorProvider rootName="App">
        <span>x</span>
      </MemoryMonitorProvider>
    );
    const nodes = Object.values(getCollector()!.getSnapshot().tree.nodes);
    const appRoot = nodes.find((n) => n.parentId === null && n.displayName === "App");
    expect(appRoot).toBeDefined();
  });
});

describe("TrackedNode", () => {
  it("registers child node with correct parentId", () => {
    render(
      <MemoryMonitorProvider>
        <TrackedNode displayName="Child1">
          <span>c1</span>
        </TrackedNode>
      </MemoryMonitorProvider>
    );
    const snap = getCollector()!.getSnapshot();
    const child = Object.values(snap.tree.nodes).find((n) => n.displayName === "Child1");
    expect(child).toBeDefined();
    expect(child!.parentId).not.toBeNull();
    const parent = child!.parentId ? snap.tree.nodes[child.parentId] : undefined;
    expect(parent).toBeDefined();
  });

  it("unmount removes node", () => {
    const { unmount } = render(
      <MemoryMonitorProvider>
        <TrackedNode displayName="Temp">
          <span>t</span>
        </TrackedNode>
      </MemoryMonitorProvider>
    );
    const before = Object.values(getCollector()!.getSnapshot().tree.nodes).some((n) => n.displayName === "Temp");
    expect(before).toBe(true);
    unmount();
    const after = Object.values(getCollector()!.getSnapshot().tree.nodes).some((n) => n.displayName === "Temp");
    expect(after).toBe(false);
  });
});
