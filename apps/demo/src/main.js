import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from "react";
import ReactDOM from "react-dom/client";
import { initMemoryMonitor } from "@react-memory-monitor/react";
import { MemoryMonitorProvider, TrackedNode, useMonitorState } from "@react-memory-monitor/react";
import { MemoryMonitorPanel } from "@react-memory-monitor/gui";
import "./index.css";
initMemoryMonitor({ enabled: true });
function Counter() {
    const [n, setN] = useMonitorState(0);
    return (_jsxs("div", { children: [_jsx("span", { children: n }), _jsx("button", { type: "button", onClick: () => setN(n + 1), children: "+" })] }));
}
function App() {
    return (_jsx(MemoryMonitorProvider, { children: _jsxs(TrackedNode, { displayName: "App", children: [_jsxs("div", { style: { padding: 24 }, children: [_jsx("h1", { children: "Demo" }), _jsx(Counter, {})] }), _jsx("div", { style: { position: "fixed", top: 16, right: 16, zIndex: 9999 }, children: _jsx(MemoryMonitorPanel, {}) })] }) }));
}
ReactDOM.createRoot(document.getElementById("root")).render(_jsx(React.StrictMode, { children: _jsx(App, {}) }));
//# sourceMappingURL=main.js.map