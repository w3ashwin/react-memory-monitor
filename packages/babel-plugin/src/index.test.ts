import { describe, it, expect } from "vitest";
import { transformSync } from "@babel/core";
import plugin from "./index.js";

function transform(code: string, options: { enabled?: boolean } = {}) {
  const result = transformSync(code, {
    plugins: [[plugin, options]],
    parserOpts: { sourceType: "module" },
  });
  return result?.code ?? "";
}

describe("babel-plugin-react-memory-monitor", () => {
  it("replaces useState import with useMonitorState from monitor package", () => {
    const out = transform('import { useState } from "react";');
    expect(out).toContain("@react-memory-monitor/react");
    expect(out).toContain("useMonitorState");
    expect(out).not.toContain('from "react"');
  });

  it("replaces useReducer import with useMonitorReducer", () => {
    const out = transform('import { useReducer } from "react";');
    expect(out).toContain("useMonitorReducer");
    expect(out).toContain("@react-memory-monitor/react");
  });

  it("keeps other react imports and adds monitor import", () => {
    const out = transform('import { useState, useEffect } from "react";');
    expect(out).toContain("useEffect");
    expect(out).toContain("useMonitorState");
    expect(out).toContain('from "react"');
    expect(out).toContain("@react-memory-monitor/react");
  });

  it("does not transform when enabled: false", () => {
    const out = transform('import { useState } from "react";', { enabled: false });
    expect(out).toContain('from "react"');
    expect(out).not.toContain("useMonitorState");
  });

  it("ignores non-react imports", () => {
    const out = transform('import { foo } from "other";');
    expect(out).toBe('import { foo } from "other";');
  });
});
