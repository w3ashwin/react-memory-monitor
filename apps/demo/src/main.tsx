import React from "react";
import ReactDOM from "react-dom/client";
import { initMemoryMonitor } from "@react-memory-monitor/react";
import { MemoryMonitorProvider, TrackedNode, useMonitorState } from "@react-memory-monitor/react";
import { MemoryMonitorPanel } from "@react-memory-monitor/gui";
import "./index.css";

initMemoryMonitor({ enabled: true });

function Counter() {
  const [n, setN] = useMonitorState(0);
  return (
    <div>
      <span>{n}</span>
      <button type="button" onClick={() => setN(n + 1)}>+</button>
    </div>
  );
}

function App() {
  return (
    <MemoryMonitorProvider>
      <TrackedNode displayName="App">
        <div style={{ padding: 24 }}>
          <h1>Demo</h1>
          <Counter />
        </div>
        <div style={{ position: "fixed", top: 16, right: 16, zIndex: 9999 }}>
          <MemoryMonitorPanel />
        </div>
      </TrackedNode>
    </MemoryMonitorProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
