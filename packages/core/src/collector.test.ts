import { describe, it, expect, vi, beforeEach } from "vitest";
import { Collector } from "./collector.js";

describe("Collector", () => {
  let collector: Collector;

  beforeEach(() => {
    collector = new Collector();
  });

  describe("registerNode", () => {
    it("adds a root node", () => {
      collector.registerNode("root", null, "App", "component");
      const snap = collector.getSnapshot();
      expect(snap.tree.nodes["root"]).toEqual({
        id: "root",
        displayName: "App",
        type: "component",
        parentId: null,
        childIds: [],
      });
    });

    it("adds child and updates parent childIds", () => {
      collector.registerNode("root", null, "App", "component");
      collector.registerNode("child1", "root", "Child", "component");
      const snap = collector.getSnapshot();
      expect(snap.tree.nodes["root"].childIds).toEqual(["child1"]);
      expect(snap.tree.nodes["child1"].parentId).toBe("root");
    });

    it("forms correct tree with multiple nodes", () => {
      collector.registerNode("a", null, "A", "component");
      collector.registerNode("b", "a", "B", "component");
      collector.registerNode("c", "a", "C", "component");
      collector.registerNode("d", "b", "D", "component");
      const snap = collector.getSnapshot();
      expect(snap.tree.nodes["a"].childIds).toEqual(expect.arrayContaining(["b", "c"]));
      expect(snap.tree.nodes["b"].childIds).toEqual(["d"]);
    });

    it("registers context type node", () => {
      collector.registerNode("ctx", null, "ThemeContext", "context");
      const snap = collector.getSnapshot();
      expect(snap.tree.nodes["ctx"].type).toBe("context");
    });
  });

  describe("unregisterNode", () => {
    it("removes node and its state", () => {
      collector.registerNode("n", null, "N", "component");
      collector.setState("n", "x", 1);
      collector.unregisterNode("n");
      const snap = collector.getSnapshot();
      expect(snap.tree.nodes["n"]).toBeUndefined();
      expect(snap.state.stateByNode["n"]).toBeUndefined();
    });

    it("removes id from parent childIds", () => {
      collector.registerNode("p", null, "P", "component");
      collector.registerNode("c", "p", "C", "component");
      collector.unregisterNode("c");
      expect(collector.getSnapshot().tree.nodes["p"].childIds).toEqual([]);
    });

    it("no-op when node does not exist", () => {
      collector.registerNode("p", null, "P", "component");
      collector.unregisterNode("nonexistent");
      expect(collector.getSnapshot().tree.nodes["p"]).toBeDefined();
    });
  });

  describe("setState", () => {
    it("updates stateByNode and notifies subscribers", async () => {
      const listener = vi.fn();
      collector.subscribe(listener);
      collector.registerNode("n", null, "N", "component");
      collector.setState("n", "count", 42);
      await new Promise((r) => setTimeout(r, 10));
      expect(listener).toHaveBeenCalled();
      const snap = collector.getSnapshot();
      expect(snap.state.stateByNode["n"].count).toBe(42);
    });

    it("batches multiple setState into one emit (next tick)", async () => {
      const listener = vi.fn();
      collector.subscribe(listener);
      collector.registerNode("n", null, "N", "component");
      collector.setState("n", "a", 1);
      collector.setState("n", "b", 2);
      await new Promise((r) => setTimeout(r, 10));
      expect(listener).toHaveBeenCalledTimes(1);
      const snap = collector.getSnapshot();
      expect(snap.state.stateByNode["n"]).toEqual({ a: 1, b: 2 });
    });
  });

  describe("applyState", () => {
    it("invokes registered setter and updates snapshot", () => {
      const setter = vi.fn();
      collector.setters.set("n:count", setter);
      collector.registerNode("n", null, "N", "component");
      collector.setState("n", "count", 0);
      collector.applyState("n", "count", 10);
      expect(setter).toHaveBeenCalledWith(10);
      expect(collector.getSnapshot().state.stateByNode["n"].count).toBe(10);
    });

    it("still updates snapshot when no setter registered", () => {
      collector.registerNode("n2", null, "N2", "component");
      collector.applyState("n2", "foo", "bar");
      expect(collector.getSnapshot().state.stateByNode["n2"].foo).toBe("bar");
    });

    it("updates snapshot even when setter throws", () => {
      collector.setters.set("n3:z", () => {
        throw new Error("setter error");
      });
      collector.registerNode("n3", null, "N3", "component");
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      collector.applyState("n3", "z", 99);
      expect(warn).toHaveBeenCalled();
      expect(collector.getSnapshot().state.stateByNode["n3"].z).toBe(99);
      warn.mockRestore();
    });
  });

  describe("setStoreState / store adapter", () => {
    it("setStoreState updates storeStateByStoreId", () => {
      collector.setStoreState("redux", { user: "alice" });
      const snap = collector.getSnapshot();
      expect(snap.state.storeStateByStoreId["redux"]).toEqual({ user: "alice" });
    });

    it("registerStoreAdapter subscribes and initial state appears", () => {
      const adapter = {
        id: "myStore",
        subscribe: vi.fn(() => () => {}),
        getState: () => ({ foo: 1 }),
      };
      collector.registerStoreAdapter(adapter);
      expect(adapter.subscribe).toHaveBeenCalled();
      expect(collector.getSnapshot().state.storeStateByStoreId["myStore"]).toEqual({ foo: 1 });
    });

    it("unregisterStoreAdapter removes store and unsubscribes", () => {
      const unsub = vi.fn();
      const adapter = {
        id: "s",
        subscribe: () => unsub,
        getState: () => ({}),
      };
      collector.registerStoreAdapter(adapter);
      collector.unregisterStoreAdapter("s");
      expect(unsub).toHaveBeenCalled();
      expect(collector.getSnapshot().state.storeStateByStoreId["s"]).toBeUndefined();
    });

    it("applyStoreState calls adapter.setState when available", () => {
      const setState = vi.fn();
      const adapter = {
        id: "s2",
        subscribe: () => () => {},
        getState: () => ({ x: 0 }),
        setState,
      };
      collector.registerStoreAdapter(adapter);
      collector.applyStoreState("s2", { x: 10 });
      expect(setState).toHaveBeenCalledWith({ x: 10 });
      expect(collector.getSnapshot().state.storeStateByStoreId["s2"]).toEqual({ x: 10 });
    });

    it("applyStoreState still updates snapshot when adapter.setState throws", () => {
      const adapter = {
        id: "s3",
        subscribe: () => () => {},
        getState: () => ({}),
        setState: () => {
          throw new Error("adapter error");
        },
      };
      collector.registerStoreAdapter(adapter);
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      collector.applyStoreState("s3", { y: 1 });
      expect(warn).toHaveBeenCalled();
      expect(collector.getSnapshot().state.storeStateByStoreId["s3"]).toEqual({ y: 1 });
      warn.mockRestore();
    });

    it("registerStoreAdapter idempotent for same id", () => {
      const sub = vi.fn(() => () => {});
      const adapter = { id: "idem", subscribe: sub, getState: () => ({}) };
      collector.registerStoreAdapter(adapter);
      collector.registerStoreAdapter(adapter);
      expect(sub).toHaveBeenCalledTimes(1);
    });
  });

  describe("subscribe", () => {
    it("unsubscribe stops notifications", async () => {
      const listener = vi.fn();
      const unsub = collector.subscribe(listener);
      collector.registerNode("n", null, "N", "component");
      await new Promise((r) => setTimeout(r, 10));
      expect(listener).toHaveBeenCalledTimes(1);
      unsub();
      collector.setState("n", "x", 1);
      await new Promise((r) => setTimeout(r, 10));
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("listener throw is caught and other listeners still run", async () => {
      const bad = vi.fn(() => {
        throw new Error("listener error");
      });
      const good = vi.fn();
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      collector.subscribe(bad);
      collector.subscribe(good);
      collector.registerNode("n", null, "N", "component");
      await new Promise((r) => setTimeout(r, 10));
      expect(warn).toHaveBeenCalled();
      expect(good).toHaveBeenCalled();
      warn.mockRestore();
    });
  });

  describe("debounce", () => {
    it("with debounceMs emits after delay", async () => {
      const c = new Collector({ debounceMs: 20 });
      const listener = vi.fn();
      c.subscribe(listener);
      c.registerNode("n", null, "N", "component");
      expect(listener).not.toHaveBeenCalled();
      await new Promise((r) => setTimeout(r, 25));
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });
});
