import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryMonitorPanel } from "./panel.jsx";

describe("MemoryMonitorPanel", () => {
  it("renders title and no snapshot message when no channel", () => {
    render(<MemoryMonitorPanel />);
    expect(screen.getByText("React Memory Monitor")).toBeTruthy();
    expect(screen.getAllByText(/No snapshot/).length).toBeGreaterThanOrEqual(1);
  });
});
