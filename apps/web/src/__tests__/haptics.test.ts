import { describe, expect, it, vi, afterEach } from "vitest";
import { triggerHaptic } from "../utils/haptics";

describe("Mobile & Tablet Haptic Feedback Utility", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("invokes navigator.vibrate with distinct gentle patterns when supported", () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", {
      value: vibrate,
      configurable: true,
    });

    expect(triggerHaptic("light")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(8);

    expect(triggerHaptic("medium")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(14);

    expect(triggerHaptic("success")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith([10, 28, 12]);

    expect(triggerHaptic("error")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith([16, 40, 22]);

    expect(triggerHaptic("zoomTick")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(4);

    expect(triggerHaptic("zoomLimit")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith([12, 22, 10]);
  });

  it("fails silently and returns false when Vibration API is unavailable", () => {
    Object.defineProperty(navigator, "vibrate", {
      value: undefined,
      configurable: true,
    });
    expect(() => triggerHaptic("light")).not.toThrow();
    expect(triggerHaptic("light")).toBe(false);
  });
});
