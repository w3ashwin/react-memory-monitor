import type { ReactNode } from "react";
import { useContext, useMemo, useRef, useLayoutEffect } from "react";
import { getCollector } from "./init";
import { MemoryMonitorNodeContext } from "./context";

let nodeCounter = 0;

function nextNodeId(): string {
  return `node_${++nodeCounter}`;
}

export interface TrackedNodeProps {
  displayName: string;
  children: ReactNode;
  type?: "component" | "context";
}

/** Registers a node and provides its nodeId to descendants. Wrap components that use instrumented hooks. */
export function TrackedNode({
  displayName,
  children,
  type = "component",
}: TrackedNodeProps) {
  const parentInfo = useContext(MemoryMonitorNodeContext);
  const parentId = parentInfo?.nodeId ?? null;
  const nodeId = useRef<string | null>(null);
  const hookIndexRef = useRef(0);
  const collector = getCollector();

  if (!nodeId.current) {
    nodeId.current = nextNodeId();
  }
  const id = nodeId.current;

  useLayoutEffect(() => {
    if (!collector) return;
    collector.registerNode(id, parentId, displayName, type);
    return () => {
      collector.unregisterNode(id);
    };
  }, [collector, id, parentId, displayName, type]);

  const value = useMemo(
    () => ({ nodeId: id, displayName, hookIndexRef }),
    [id, displayName]
  );

  return (
    <MemoryMonitorNodeContext.Provider value={value}>
      {children}
    </MemoryMonitorNodeContext.Provider>
  );
}

export interface MemoryMonitorProviderProps {
  children: ReactNode;
  /** Optional display name for root (default "Root") */
  rootName?: string;
}

/**
 * Wraps the app and provides node context so instrumented hooks can report state.
 * Use TrackedNode inside to register component/context nodes.
 */
export function MemoryMonitorProvider({
  children,
  rootName = "Root",
}: MemoryMonitorProviderProps) {
  const rootId = useRef<string | null>(null);
  const collector = getCollector();

  if (!rootId.current) {
    rootId.current = nextNodeId();
  }
  const id = rootId.current;

  useLayoutEffect(() => {
    if (!collector) return;
    collector.registerNode(id, null, rootName, "component");
    return () => {
      collector.unregisterNode(id);
    };
  }, [collector, id, rootName]);

  const hookIndexRef = useRef(0);
  const value = useMemo(
    () => ({ nodeId: id, displayName: rootName, hookIndexRef }),
    [id, rootName]
  );

  return (
    <MemoryMonitorNodeContext.Provider value={value}>
      {children}
    </MemoryMonitorNodeContext.Provider>
  );
}

