import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

// Mock WebGL canvas container so jsdom tests real App layout & breakpoint rules
vi.mock("../scene/AnatomyViewport", () => ({
  AnatomyViewport: () => <div data-testid="mock-viewport">3D Viewport</div>,
}));

import { App } from "../App";
import { useAnatomyStore } from "../store/useAnatomyStore";

function setViewportWidth(w: number) {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: w });
  window.dispatchEvent(new Event("resize"));
}

describe("Responsive Device Breakpoints & Accessibility", () => {
  afterEach(() => {
    cleanup();
    useAnatomyStore.getState().setMode("atlas");
    useAnatomyStore.getState().startProcess(null);
    useAnatomyStore.getState().setMobileSheetSnap("collapsed");
  });

  it("keeps both Systems navigation and Inspector open by default at 1080px laptop width with accessible Labels control", () => {
    setViewportWidth(1080);
    render(<App />);

    expect(screen.getByLabelText("Anatomy navigation")).toBeTruthy();
    expect(screen.getByLabelText("Structure inspector")).toBeTruthy();
    expect(screen.getByLabelText("Toggle anatomical labels")).toBeTruthy();
  });

  it("collapses drawers into overlay mode with backdrop dismissal on 768px tablet", () => {
    setViewportWidth(768);
    render(<App />);

    expect(screen.queryByLabelText("Anatomy navigation")).toBeNull();
    const sysToggle = screen.getByLabelText("Toggle systems drawer");
    fireEvent.click(sysToggle);
    expect(screen.getByLabelText("Anatomy navigation")).toBeTruthy();
    expect(sysToggle.getAttribute("aria-expanded")).toBe("true");
    // Click again to verify reliable re-toggle
    fireEvent.click(sysToggle);
    expect(screen.queryByLabelText("Anatomy navigation")).toBeNull();
  });

  it("allows mobile users to enter and return from Licenses & Attribution", () => {
    setViewportWidth(390);
    render(<App />);

    // Open mobile Systems tab to reach mobile Licenses link
    fireEvent.click(screen.getByRole("button", { name: /Systems/i }));
    fireEvent.click(screen.getByRole("button", { name: /Licenses & Attribution/i }));
    expect(screen.getByText(/Open-Source Licenses/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Back to Atlas/i }));
    expect(screen.queryByText(/Open-Source Licenses/i)).toBeNull();
  });

  it("exposes an accessible label on the Process Slideshow Deep Dive button", () => {
    setViewportWidth(360);
    render(<App />);
    act(() => {
      useAnatomyStore.getState().startProcess("respiratory");
    });
    expect(screen.getByLabelText("Deep dive active organ")).toBeTruthy();
    expect(screen.getByLabelText("Close process slideshow")).toBeTruthy();
  });
});
