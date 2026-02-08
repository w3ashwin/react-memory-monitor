import type { StoreAdapter } from "@react-memory-monitor/core";

type ReduxStore = {
  subscribe(listener: () => void): () => void;
  getState(): unknown;
  dispatch?: (action: unknown) => unknown;
};

/**
 * Creates a store adapter for a Redux store so its state appears in the memory monitor.
 * If the store has dispatch, the state inspector can use it (e.g. replace state via a known action).
 */
export function createReduxAdapter(store: ReduxStore, id: string = "redux"): StoreAdapter {
  return {
    id,
    subscribe(cb: () => void) {
      return store.subscribe(cb);
    },
    getState() {
      return store.getState();
    },
    ...(typeof store.dispatch === "function" && {
      dispatch: store.dispatch.bind(store),
    }),
  };
}
