import type { ManifestOrgan, SystemSlug } from "../data/types";

export const MOUSE_TAP_SLOP_PX = 8;
export const TOUCH_TAP_SLOP_PX = 18;
export const MOUSE_TAP_MAX_MS = 600;
export const TOUCH_TAP_MAX_MS = 650;

export interface TapPoint {
  x: number;
  y: number;
  ts: number;
  pointerId: number;
  pointerType: string;
  button?: number;
}

/**
 * Cleanly distinguishes real finger taps from orbit drags, long-presses, and
 * two-finger pinch/zoom gestures on mobile and tablet touchscreens.
 */
export function evaluateTapGesture(
  start: TapPoint | null,
  end: TapPoint,
  multiTouchDetected: boolean
): boolean {
  if (!start || multiTouchDetected) return false;
  if (start.pointerId !== end.pointerId) return false;

  const isMouse = end.pointerType === "mouse" || start.pointerType === "mouse";
  if (isMouse && end.button !== undefined && end.button !== 0) return false;

  const dist = Math.hypot(end.x - start.x, end.y - start.y);
  const elapsed = end.ts - start.ts;

  if (elapsed < 0) return false;
  if (isMouse) {
    return dist <= MOUSE_TAP_SLOP_PX && elapsed <= MOUSE_TAP_MAX_MS;
  }
  // Real finger taps naturally roll 6–18px and touch pointer events may report button -1/undefined
  return dist <= TOUCH_TAP_SLOP_PX && elapsed <= TOUCH_TAP_MAX_MS;
}

/**
 * Formats Z-Anatomy mesh node names that are absent from manifest.json
 * (e.g. "(Abdominal part of pectoralis major muscle).l", "Diaphragm.o1r", "Adductor pollicis.e1l")
 * into crisp human-readable anatomical names while preserving side/attachment meaning.
 */
export function formatFallbackOrganName(rawName: string): string {
  let cleaned = rawName.trim();
  let qualifier = "";

  const originMatch = cleaned.match(/\.o\d*([lr])$/i);
  const insertionMatch = cleaned.match(/\.e\d*([lr])$/i);
  const sideMatch = cleaned.match(/\.([lr])$/i);

  if (originMatch) {
    qualifier = originMatch[1].toLowerCase() === "l" ? " (origin, left)" : " (origin, right)";
    cleaned = cleaned.slice(0, -originMatch[0].length);
  } else if (insertionMatch) {
    qualifier = insertionMatch[1].toLowerCase() === "l" ? " (insertion, left)" : " (insertion, right)";
    cleaned = cleaned.slice(0, -insertionMatch[0].length);
  } else if (sideMatch) {
    qualifier = sideMatch[1].toLowerCase() === "l" ? " (left)" : " (right)";
    cleaned = cleaned.slice(0, -sideMatch[0].length);
  }

  cleaned = cleaned.replace(/^\((.+)\)$/, "$1").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return `${cleaned}${qualifier}` || "Anatomical structure";
}

/**
 * Synthesizes a minimal ManifestOrgan so every visible mesh across all systems
 * (including the 400 Z-Anatomy sub-structures and origin/insertion patches not
 * listed in manifest.json) remains cleanly selectable and inspectable.
 */
export function createFallbackManifestOrgan(
  organId: string,
  displayName: string,
  system: SystemSlug,
  rawNodeName: string
): ManifestOrgan {
  const formatted = formatFallbackOrganName(displayName || rawNodeName);
  return {
    organ_id: organId,
    name_en: formatted,
    ta2_latin: "",
    mesh_file: "",
    node: rawNodeName,
    system,
    path: [],
  };
}
