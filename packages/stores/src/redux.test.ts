import { describe, it, expect, vi } from "vitest";
import { createReduxAdapter } from "./redux.js";

describe("createReduxAdapter", () => {
  it("returns adapter with id, subscribe, getState", () => {
    const store = {
      subscribe: vi.fn(() => () => {}),
      getState: () => ({ count: 0 }),
    };
    const adapter = createReduxAdapter(store);
    expect(adapter.id).toBe("redux");
    expect(adapter.getState()).toEqual({ count: 0 });
    adapter.subscribe(() => {});
    expect(store.subscribe).toHaveBeenCalled();
  });

  it("uses custom id when provided", () => {
    const adapter = createReduxAdapter({ subscribe: () => () => {}, getState: () => ({}) }, "my-store");
    expect(adapter.id).toBe("my-store");
  });

  it("includes dispatch when store has dispatch", () => {
    const dispatch = vi.fn();
    const store = {
      subscribe: () => () => {},
      getState: () => ({}),
      dispatch,
    };
    const adapter = createReduxAdapter(store);
    expect(adapter.dispatch).toBeDefined();
    adapter.dispatch!({ type: "TEST" });
    expect(dispatch).toHaveBeenCalledWith({ type: "TEST" });
  });

  it("unsubscribe stops updates", () => {
    const unsub = vi.fn();
    const store = {
      subscribe: () => unsub,
      getState: () => ({}),
    };
    const adapter = createReduxAdapter(store);
    const remove = adapter.subscribe(() => {});
    remove();
    expect(unsub).toHaveBeenCalled();
  });
});
