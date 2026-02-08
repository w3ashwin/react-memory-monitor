import { useState, useCallback } from "react";
import type { NodeId } from "@react-memory-monitor/core";
import { useSnapshot } from "./use-snapshot";
import { Tree } from "./tree";
import { StateBlocks } from "./state-blocks";
import { StateInspector } from "./state-inspector";

export interface MemoryMonitorPanelProps {
  style?: React.CSSProperties;
}

export function MemoryMonitorPanel({ style }: MemoryMonitorPanelProps) {
  const snapshot = useSnapshot();
  const [selectedNodeId, setSelectedNodeId] = useState<NodeId | null>(null);
  const [selectedStateKey, setSelectedStateKey] = useState<string | null>(null);

  const selectedStateValue =
    snapshot && selectedNodeId && selectedStateKey
      ? snapshot.state.stateByNode[selectedNodeId]?.[selectedStateKey]
      : undefined;

  const onApply = useCallback((nodeId: NodeId, stateKey: string, value: unknown) => {
    if (typeof window !== "undefined" && window.__REACT_MEMORY_MONITOR__?.setState) {
      window.__REACT_MEMORY_MONITOR__.setState(nodeId, stateKey, value);
    }
  }, []);

  const onClear = useCallback((nodeId: NodeId, stateKey: string) => {
    if (typeof window !== "undefined" && window.__REACT_MEMORY_MONITOR__?.setState) {
      window.__REACT_MEMORY_MONITOR__.setState(nodeId, stateKey, undefined);
    }
  }, []);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 400,
        maxHeight: "80vh",
        background: "#252526",
        color: "#ccc",
        fontFamily: "system-ui, sans-serif",
        borderRadius: 8,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          padding: "8px 12px",
          background: "#333",
          fontWeight: "bold",
          fontSize: 14,
        }}
      >
        React Memory Monitor
      </div>
      <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>
        <div
          style={{
            width: "45%",
            borderRight: "1px solid #444",
            overflow: "auto",
            padding: 4,
          }}
        >
          <Tree
            snapshot={snapshot}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => {
              setSelectedNodeId(id);
              setSelectedStateKey(null);
            }}
          />
        </div>
        <div
          style={{
            flex: 1,
            overflow: "auto",
            padding: 4,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <StateBlocks
            snapshot={snapshot}
            selectedNodeId={selectedNodeId}
            onSelectStateKey={setSelectedStateKey}
            selectedStateKey={selectedStateKey}
          />
          <StateInspector
            snapshot={snapshot}
            selectedNodeId={selectedNodeId}
            selectedStateKey={selectedStateKey}
            selectedStateValue={selectedStateValue}
            onApply={onApply}
            onClear={onClear}
          />
        </div>
      </div>
    </div>
  );
}
