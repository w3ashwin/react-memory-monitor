import type { ReactNode } from "react";
import { createContext, useContext, useLayoutEffect } from "react";
import { getCollector } from "./init";
import { isEnabled } from "./init";
import { MemoryMonitorNodeContext } from "./context";
import { TrackedNode } from "./provider";

function ReportContextValue({ value, children }: { value: unknown; children: ReactNode }) {
  const nodeInfo = useContext(MemoryMonitorNodeContext);
  const collector = getCollector();
  useLayoutEffect(() => {
    if (!isEnabled() || !nodeInfo || !collector) return;
    collector.setState(nodeInfo.nodeId, "value", value);
  }, [nodeInfo?.nodeId, value, collector]);
  return <>{children}</>;
}

/**
 * Wraps a React Context.Provider so the provider node is registered with type "context" and its value is reported.
 */
export function createTrackedContext<T>(context: React.Context<T>, displayName: string) {
  const TrackedProvider = ({ value, children }: { value: T; children: ReactNode }) => (
    <TrackedNode displayName={displayName} type="context">
      <ReportContextValue value={value}>
        <context.Provider value={value}>{children}</context.Provider>
      </ReportContextValue>
    </TrackedNode>
  );
  TrackedProvider.displayName = `${displayName}.Provider`;
  return {
    Provider: TrackedProvider,
    Consumer: context.Consumer,
    displayName,
    _context: context,
  };
}

/** Helper: use the original context from createTrackedContext for reading. */
export function useTrackedContext<T>(tracked: { _context: React.Context<T> }) {
  return useContext(tracked._context);
}
