import { useMemo } from "react";
import { VariableSizeList as List } from "react-window";
import type { NodeId, Snapshot } from "@react-memory-monitor/core";

const LARGE_JSON_LINE_THRESHOLD = 50;
const LINE_HEIGHT = 16;

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function JsonBlock({ value }: { value: unknown }) {
  const str = useMemo(() => safeStringify(value), [value]);
  const lines = useMemo(() => str.split("\n"), [str]);
  const isLarge = lines.length > LARGE_JSON_LINE_THRESHOLD;

  if (isLarge) {
    return (
      <List
        height={200}
        itemCount={lines.length}
        itemSize={() => LINE_HEIGHT}
        width="100%"
        style={{ background: "#1e1e1e" }}
      >
        {({ index, style }) => (
          <div
            style={{
              ...style,
              paddingLeft: 8,
              fontSize: 11,
              fontFamily: "monospace",
              color: "#d4d4d4",
            }}
          >
            {lines[index]}
          </div>
        )}
      </List>
    );
  }

  return (
    <pre
      style={{
        margin: 0,
        padding: 8,
        fontSize: 11,
        overflow: "auto",
        background: "#1e1e1e",
        color: "#d4d4d4",
      }}
    >
      {str}
    </pre>
  );
}

export interface StateBlocksProps {
  snapshot: Snapshot | null;
  selectedNodeId: NodeId | null;
  selectedStateKey?: string | null;
  onSelectStateKey?: (key: string | null) => void;
}

export function StateBlocks({
  snapshot,
  selectedNodeId,
  selectedStateKey = null,
  onSelectStateKey,
}: StateBlocksProps) {
  if (!snapshot) {
    return (
      <div style={{ padding: 8, color: "#888" }}>No snapshot</div>
    );
  }

  const stateForNode = selectedNodeId
    ? snapshot.state.stateByNode[selectedNodeId]
    : null;

  if (!selectedNodeId) {
    return (
      <div style={{ padding: 8, color: "#888" }}>
        Select a node to view state
      </div>
    );
  }

  if (!stateForNode || Object.keys(stateForNode).length === 0) {
    return (
      <div style={{ padding: 8, color: "#888" }}>
        No state for this node
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {Object.entries(stateForNode).map(([key, value]) => (
        <div key={key}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelectStateKey?.(key)}
            style={{
              padding: "4px 8px",
              background: selectedStateKey === key ? "#3d3d3d" : "#2d2d2d",
              fontWeight: "bold",
              fontSize: 12,
              cursor: onSelectStateKey ? "pointer" : "default",
            }}
          >
            {key}
          </div>
          <JsonBlock value={value} />
        </div>
      ))}
    </div>
  );
}
