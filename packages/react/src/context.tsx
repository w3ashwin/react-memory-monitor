import type { MutableRefObject } from "react";
import { createContext } from "react";

export interface NodeInfo {
  nodeId: string;
  displayName: string;
  hookIndexRef: MutableRefObject<number>;
}

export const MemoryMonitorNodeContext = createContext<NodeInfo | null>(null);
