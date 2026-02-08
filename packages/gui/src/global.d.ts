import type { Snapshot } from "@react-memory-monitor/core";

declare global {
  interface Window {
    __REACT_MEMORY_MONITOR__?: {
      getSnapshot(): Snapshot;
      subscribe(listener: (snapshot: Snapshot) => void): () => void;
      setState?(nodeId: string, stateKey: string, value: unknown): void;
      setStoreState?(storeId: string, value: unknown): void;
    };
  }
}

export {};
