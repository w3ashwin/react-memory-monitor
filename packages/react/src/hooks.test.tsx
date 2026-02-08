import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { initMemoryMonitor, getCollector, setEnabled } from "./init.js";
import { MemoryMonitorProvider, TrackedNode } from "./provider.jsx";
import { useMonitorState, useMonitorReducer } from "./hooks.js";

beforeEach(() => {
  setEnabled(true);
  initMemoryMonitor();
});

function getStateByNode() {
  return getCollector()!.getSnapshot().state.stateByNode;
}

async function waitForEmit() {
  await new Promise((r) => setTimeout(r, 15));
}

it("collector is shared and receives setState", async () => {
  const collector = getCollector();
  expect(collector).not.toBeNull();
  collector!.registerNode("test-node", null, "Test", "component");
  collector!.setState("test-node", "x", 1);
  await waitForEmit();
  const snap = collector!.getSnapshot();
  expect(snap.state.stateByNode["test-node"]?.x).toBe(1);
});

describe("useMonitorState", () => {
  it("behaves like useState and updates when clicked", async () => {
    function Comp() {
      const [n, setN] = useMonitorState(0);
      return (
        <button onClick={() => setN(n + 1)}>
          {n}
        </button>
      );
    }
    await act(async () => {
      render(
        <MemoryMonitorProvider>
          <TrackedNode displayName="Comp">
            <Comp />
          </TrackedNode>
        </MemoryMonitorProvider>
      );
    });
    const btn = screen.getByRole("button", { name: "0" });
    await act(async () => btn.click());
    expect(btn.textContent).toBe("1");
  });

  it("works without Provider (no context)", async () => {
    function Comp() {
      const [n, setN] = useMonitorState(10);
      return <button onClick={() => setN(n + 1)}>{n}</button>;
    }
    await act(async () => {
      render(<Comp />);
    });
    const btn = screen.getByRole("button", { name: "10" });
    await act(async () => btn.click());
    expect(btn.textContent).toBe("11");
  });

  it("does not report when disabled", async () => {
    initMemoryMonitor({ enabled: false });
    function Comp() {
      const [n] = useMonitorState(42);
      return <span>{n}</span>;
    }
    render(
      <MemoryMonitorProvider>
        <TrackedNode displayName="C">
          <Comp />
        </TrackedNode>
      </MemoryMonitorProvider>
    );
    await waitForEmit();
    const snap = getCollector()!.getSnapshot();
    const nodeC = Object.values(snap.tree.nodes).find((n) => n.displayName === "C");
    expect(nodeC).toBeDefined();
    const stateForC = snap.state.stateByNode[nodeC!.id];
    expect(stateForC?.state_0).toBeUndefined();
  });
});

describe("useMonitorReducer", () => {
  it("behaves like useReducer and updates when dispatch", async () => {
    function reducer(state: number, action: { type: string }) {
      if (action.type === "inc") return state + 1;
      return state;
    }
    function Comp() {
      const [n, dispatch] = useMonitorReducer(reducer, 0);
      return (
        <button onClick={() => dispatch({ type: "inc" })}>
          {n}
        </button>
      );
    }
    await act(async () => {
      render(
        <MemoryMonitorProvider>
          <TrackedNode displayName="R">
            <Comp />
          </TrackedNode>
        </MemoryMonitorProvider>
      );
    });
    const btn = screen.getByRole("button", { name: "0" });
    await act(async () => btn.click());
    expect(btn.textContent).toBe("1");
  });
});
