import type { StoreAdapter } from "@react-memory-monitor/core";
import { Collector } from "@react-memory-monitor/core";

export interface InitOptions {
  enabled?: boolean;
  storeAdapters?: StoreAdapter[];
}

let globalCollector: Collector | null = null;
let enabled = true;

export function initMemoryMonitor(options: InitOptions = {}): Collector {
  enabled = options.enabled !== false;
  if (!globalCollector) {
    globalCollector = new Collector();
  }
  if (options.storeAdapters?.length) {
    for (const adapter of options.storeAdapters) {
      globalCollector.registerStoreAdapter(adapter);
    }
  }
  if (typeof window !== "undefined") {
    (window as unknown as { __REACT_MEMORY_MONITOR__?: unknown }).__REACT_MEMORY_MONITOR__ = {
      getSnapshot: () => globalCollector!.getSnapshot(),
      subscribe: (listener: (s: ReturnType<Collector["getSnapshot"]>) => void) =>
        globalCollector!.subscribe(listener),
      setState: (nodeId: string, stateKey: string, value: unknown) =>
        globalCollector!.applyState(nodeId, stateKey, value),
      setStoreState: (storeId: string, value: unknown) =>
        globalCollector!.applyStoreState(storeId, value),
    };
  }
  return globalCollector;
}

export function getCollector(): Collector | null {
  return globalCollector;
}

export function isEnabled(): boolean {
  return enabled;
}

export function setEnabled(value: boolean): void {
  enabled = value;
}
