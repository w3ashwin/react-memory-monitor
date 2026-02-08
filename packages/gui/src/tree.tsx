import type { ReactNode } from "react";
import { useState } from "react";
import type { NodeId, Snapshot, TreeNode } from "@react-memory-monitor/core";

export interface TreeProps {
  snapshot: Snapshot | null;
  selectedNodeId: NodeId | null;
  onSelectNode: (id: NodeId | null) => void;
}

function TreeNodeItem({
  node,
  snapshot,
  selectedNodeId,
  onSelectNode,
  depth,
}: {
  node: TreeNode;
  snapshot: Snapshot;
  selectedNodeId: NodeId | null;
  onSelectNode: (id: NodeId | null) => void;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.childIds.length > 0;
  const isSelected = selectedNodeId === node.id;
  const isContext = node.type === "context";

  const children: ReactNode[] = [];
  if (expanded && hasChildren) {
    for (const id of node.childIds) {
      const child = snapshot.tree.nodes[id];
      if (child) {
        children.push(
          <TreeNodeItem
            key={child.id}
            node={child}
            snapshot={snapshot}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
            depth={depth + 1}
          />
        );
      }
    }
  }

  return (
    <div style={{ marginLeft: depth * 12 }}>
      <div
        role="treeitem"
        aria-expanded={hasChildren ? expanded : undefined}
        onClick={() => onSelectNode(node.id)}
        onDoubleClick={() => hasChildren && setExpanded((e) => !e)}
        style={{
          padding: "2px 4px",
          cursor: "pointer",
          backgroundColor: isSelected ? "var(--selected-bg, #333)" : "transparent",
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        {hasChildren && (
          <span style={{ width: 14 }}>{expanded ? "▼" : "▶"}</span>
        )}
        {!hasChildren && <span style={{ width: 14 }} />}
        {isContext && (
          <span title="Context" style={{ opacity: 0.8 }}>
            [ctx]
          </span>
        )}
        <span>{node.displayName}</span>
      </div>
      {children}
    </div>
  );
}

export function Tree({ snapshot, selectedNodeId, onSelectNode }: TreeProps) {
  if (!snapshot) {
    return (
      <div style={{ padding: 8, color: "#888" }}>
        No snapshot. Wrap your app with MemoryMonitorProvider and initMemoryMonitor().
      </div>
    );
  }

  const roots = Object.values(snapshot.tree.nodes).filter((n) => n.parentId === null);
  if (roots.length === 0) {
    return <div style={{ padding: 8 }}>No nodes</div>;
  }

  return (
    <div role="tree" style={{ fontFamily: "monospace", fontSize: 12 }}>
      {roots.map((node) => (
        <TreeNodeItem
          key={node.id}
          node={node}
          snapshot={snapshot}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
          depth={0}
        />
      ))}
    </div>
  );
}
