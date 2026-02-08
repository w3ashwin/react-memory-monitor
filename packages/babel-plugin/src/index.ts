import type { PluginObj } from "@babel/core";

const REACT_SOURCE = "react";
const MONITOR_SOURCE = "@react-memory-monitor/react";

export interface ReactMemoryMonitorPluginOptions {
  enabled?: boolean;
}

interface BabelPluginApi {
  types: typeof import("@babel/core").types;
}

export default function reactMemoryMonitorPlugin(
  babel: BabelPluginApi,
  options: ReactMemoryMonitorPluginOptions = {}
): PluginObj {
  const enabled = options.enabled !== false;
  const t = babel.types;

  return {
    name: "react-memory-monitor",
    visitor: {
      ImportDeclaration(path) {
        if (!enabled) return;
        if (path.node.source.value !== REACT_SOURCE) return;

        const specifiers = path.node.specifiers;
        const monitor: Array<{ imported: string; local: string }> = [];
        const rest: typeof specifiers = [];

        for (const s of specifiers) {
          if (s.type === "ImportSpecifier" && s.imported.type === "Identifier") {
            const name = s.imported.name;
            const local = s.local.name;
            if (name === "useState") {
              monitor.push({ imported: "useMonitorState", local });
              continue;
            }
            if (name === "useReducer") {
              monitor.push({ imported: "useMonitorReducer", local });
              continue;
            }
          }
          rest.push(s);
        }

        if (monitor.length === 0) return;

        path.insertAfter(
          t.importDeclaration(
            monitor.map(({ imported, local }) =>
              t.importSpecifier(t.identifier(local), t.identifier(imported))
            ),
            t.stringLiteral(MONITOR_SOURCE)
          )
        );
        path.node.specifiers = rest;
        if (rest.length === 0) {
          path.remove();
        }
      },
    },
  };
}
