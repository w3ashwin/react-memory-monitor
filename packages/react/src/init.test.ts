import { describe, it, expect, beforeEach } from "vitest";
import { initMemoryMonitor, getCollector, isEnabled, setEnabled } from "./init.js";

describe("initMemoryMonitor", () => {
  beforeEach(() => {
    setEnabled(true);
  });

  it("returns a collector and storeAdapters are registered", () => {
    const adapter = {
      id: "test-store",
      subscribe: () => () => {},
      getState: () => ({ x: 1 }),
    };
    const collector = initMemoryMonitor({ storeAdapters: [adapter] });
    expect(collector).toBeDefined();
    const snap = collector.getSnapshot();
    expect(snap.state.storeStateByStoreId["test-store"]).toEqual({ x: 1 });
  });

  it("enabled: false prevents updates", () => {
    initMemoryMonitor({ enabled: false });
    expect(isEnabled()).toBe(false);
    const c = getCollector();
    expect(c).toBeDefined();
  });

  it("getCollector returns same instance after init", () => {
    const c1 = initMemoryMonitor();
    const c2 = initMemoryMonitor();
    expect(getCollector()).toBe(c1);
    expect(c2).toBe(c1);
  });
});
