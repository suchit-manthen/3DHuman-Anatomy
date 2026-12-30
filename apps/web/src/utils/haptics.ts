export type HapticKind = "light" | "medium" | "success" | "warning" | "error";

const PATTERNS: Record<HapticKind, number | number[]> = {
  light: 8,
  medium: 14,
  warning: 18,
  success: [10, 28, 12],
  error: [16, 40, 22],
};

/**
 * Triggers gentle, native-feeling tactile haptics on touch devices that support
 * the Vibration API (Android Chrome/Edge/Firefox). Safely no-ops on desktop and
 * browsers without navigator.vibrate (e.g. iOS Safari).
 */
export function triggerHaptic(kind: HapticKind = "light"): boolean {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return false;
  }
  try {
    return Boolean(navigator.vibrate(PATTERNS[kind]));
  } catch {
    return false;
  }
}
