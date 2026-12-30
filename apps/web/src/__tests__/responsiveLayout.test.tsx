import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock WebGL canvas container so jsdom tests real App layout & breakpoint rules
vi.mock("../scene/AnatomyViewport", () => ({
  AnatomyViewport: () => <div data-testid="mock-viewport">3D Viewport</div>,
}));

import { App } from "../App";

describe("Responsive Laptop Breakpoint (Review Focus #5)", () => {
  it("keeps both Systems navigation and Inspector open by default at 1080px laptop width", () => {
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1080 });
    window.dispatchEvent(new Event("resize"));

    render(<App />);

    expect(screen.getByLabelText("Anatomy navigation")).toBeTruthy();
    expect(screen.getByLabelText("Structure inspector")).toBeTruthy();
  });
});
