import React from "react";
import { render, screen } from "@testing-library/react";
import {
  initMemoryMonitor,
  getCollector,
  MemoryMonitorProvider,
  TrackedNode,
  useMonitorState,
} from "@react-memory-monitor/react";

function Counter() {
  const [n, setN] = useMonitorState(0);
  return (
    <div>
      <span>{n}</span>
      <button type="button" onClick={() => setN(n + 1)}>
        +
      </button>
    </div>
  );
}

function IntegrationApp() {
  return (
    <MemoryMonitorProvider>
      <TrackedNode displayName="App">
        <div>
          <h1>Demo</h1>
          <TrackedNode displayName="Counter">
            <Counter />
          </TrackedNode>
        </div>
      </TrackedNode>
    </MemoryMonitorProvider>
  );
}

describe("integration", () => {
  beforeEach(() => {
    initMemoryMonitor({ enabled: true });
  });

  it("captures component tree and state in snapshot", async () => {
    render(<IntegrationApp />);

    expect(screen.getByText("Demo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "+" })).toBeTruthy();

    const collector = getCollector();
    expect(collector).not.toBeNull();

    await new Promise((r) => setTimeout(r, 20));

    const snapshot = collector!.getSnapshot();
    expect(snapshot.tree.nodes).toBeDefined();
    const nodes = Object.values(snapshot.tree.nodes);
    const displayNames = nodes.map((n) => n.displayName);

    expect(displayNames).toContain("App");
    expect(displayNames).toContain("Counter");

    const stateByNode = snapshot.state.stateByNode;
    const nodeWithState = nodes.find((n) => stateByNode[n.id] && Object.keys(stateByNode[n.id]).length > 0);
    expect(nodeWithState).toBeDefined();
    const state = nodeWithState ? stateByNode[nodeWithState.id] : {};
    const values = Object.values(state);
    expect(values).toContain(0);
  });
});
