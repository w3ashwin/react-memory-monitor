import { describe, it, expect, beforeEach } from "vitest";
import { createContext } from "react";
import { render } from "@testing-library/react";
import { initMemoryMonitor, getCollector } from "./init.js";
import { MemoryMonitorProvider } from "./provider.jsx";
import { createTrackedContext, useTrackedContext } from "./context-tracker.jsx";

beforeEach(() => {
  initMemoryMonitor();
});

describe("createTrackedContext", () => {
  it("registers context node with type context", () => {
    const Ctx = createContext<number>(0);
    const TrackedCtx = createTrackedContext(Ctx, "TestContext");
    render(
      <MemoryMonitorProvider>
        <TrackedCtx.Provider value={42}>
          <span>child</span>
        </TrackedCtx.Provider>
      </MemoryMonitorProvider>
    );
    const nodes = Object.values(getCollector()!.getSnapshot().tree.nodes);
    const ctxNode = nodes.find((n) => n.type === "context");
    expect(ctxNode).toBeDefined();
    expect(ctxNode!.displayName).toBe("TestContext");
  });

  it("reports context value in state", () => {
    const Ctx = createContext<{ count: number }>({ count: 0 });
    const TrackedCtx = createTrackedContext(Ctx, "CountContext");
    render(
      <MemoryMonitorProvider>
        <TrackedCtx.Provider value={{ count: 10 }}>
          <span>x</span>
        </TrackedCtx.Provider>
      </MemoryMonitorProvider>
    );
    const stateByNode = getCollector()!.getSnapshot().state.stateByNode;
    const withValue = Object.values(stateByNode).find((s) => s.value?.count === 10);
    expect(withValue).toBeDefined();
  });
});

describe("useTrackedContext", () => {
  it("returns value from original context", () => {
    const Ctx = createContext<string>("");
    const TrackedCtx = createTrackedContext(Ctx, "S");
    function Consumer() {
      const v = useTrackedContext(TrackedCtx);
      return <span data-testid="v">{v}</span>;
    }
    render(
      <MemoryMonitorProvider>
        <TrackedCtx.Provider value="hello">
          <Consumer />
        </TrackedCtx.Provider>
      </MemoryMonitorProvider>
    );
    expect(document.querySelector("[data-testid=v]")?.textContent).toBe("hello");
  });
});
