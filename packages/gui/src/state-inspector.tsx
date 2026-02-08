import { useState, useCallback } from "react";
import type { NodeId, Snapshot } from "@react-memory-monitor/core";

export interface StateInspectorProps {
  snapshot: Snapshot | null;
  selectedNodeId: NodeId | null;
  selectedStateKey: string | null;
  selectedStateValue: unknown;
  onApply: (nodeId: NodeId, stateKey: string, value: unknown) => void;
  onClear: (nodeId: NodeId, stateKey: string) => void;
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function StateInspector({
  snapshot,
  selectedNodeId,
  selectedStateKey,
  selectedStateValue,
  onApply,
  onClear,
}: StateInspectorProps) {
  const [editText, setEditText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleEdit = useCallback(() => {
    setEditText(safeStringify(selectedStateValue));
    setError(null);
  }, [selectedStateValue]);

  const handleApply = useCallback(() => {
    if (!selectedNodeId || !selectedStateKey) return;
    setError(null);
    try {
      const parsed = JSON.parse(editText);
      onApply(selectedNodeId, selectedStateKey, parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid JSON");
    }
  }, [selectedNodeId, selectedStateKey, editText, onApply]);

  const handleClear = useCallback(() => {
    if (!selectedNodeId || !selectedStateKey) return;
    onClear(selectedNodeId, selectedStateKey);
    setEditText("");
    setError(null);
  }, [selectedNodeId, selectedStateKey, onClear]);

  if (!selectedNodeId || !selectedStateKey) {
    return (
      <div style={{ padding: 8, color: "#888" }}>
        Select a state key to edit or clear
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          type="button"
          onClick={handleEdit}
          style={{ padding: "4px 8px", cursor: "pointer" }}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={handleClear}
          style={{ padding: "4px 8px", cursor: "pointer" }}
        >
          Clear
        </button>
      </div>
      {editText !== "" && (
        <>
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            rows={8}
            style={{
              width: "100%",
              fontFamily: "monospace",
              fontSize: 11,
              background: "#1e1e1e",
              color: "#d4d4d4",
              padding: 8,
            }}
          />
          {error && <div style={{ color: "#f44" }}>{error}</div>}
          <button
            type="button"
            onClick={handleApply}
            style={{ padding: "6px 12px", cursor: "pointer" }}
          >
            Apply
          </button>
        </>
      )}
    </div>
  );
}
