import { useSyncExternalStore } from "react";
import type { HdOrganEntry } from "../data/hdOrgans";
import type { MaterialKey } from "./materials";

export interface HdSubPartInfo {
  organId: string;
  displayName: string;
  baseMaterialKey: MaterialKey;
  isOuterShell: boolean;
}

export interface HdDeepDiveSnapshot {
  /** Which HD organ entry is currently matched for the active Deep Dive organ (if any). */
  activeEntry: HdOrganEntry | null;
  /** User preference: render the standalone NIH HRA HD model or fall back to the Atlas mesh. */
  renderMode: "hd" | "atlas";
  /** Live Draco GLB streaming progress (0..99) while loading, null when ready or idle. */
  loadingPct: number | null;
  /** Error message if loading failed (viewport automatically falls back to Atlas mesh). */
  loadError: string | null;
  /** Named internal sub-structures discovered in the loaded HD GLB. */
  parts: HdSubPartInfo[];
  /** Sub-structure organIds currently hidden by the user in Deep Dive Studio. */
  hiddenPartIds: string[];
  /** Whether outer capsules/envelopes are rendered as translucent anatomical glass. */
  translucentShells: boolean;
  /** Currently clicked/focused internal sub-structure inside the HD model. */
  focusedPartId: string | null;
  /** Currently hovered internal sub-structure display name (desktop tooltip / caption). */
  hoveredPartName: string | null;
}

const INITIAL_SNAPSHOT: HdDeepDiveSnapshot = {
  activeEntry: null,
  renderMode: "hd",
  loadingPct: null,
  loadError: null,
  parts: [],
  hiddenPartIds: [],
  translucentShells: true,
  focusedPartId: null,
  hoveredPartName: null,
};

let snapshot: HdDeepDiveSnapshot = INITIAL_SNAPSHOT;
const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
}

function setSnapshot(patch: Partial<HdDeepDiveSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  emit();
}

export const hdDeepDiveActions = {
  syncActiveEntry(entry: HdOrganEntry | null) {
    if (snapshot.activeEntry?.id === entry?.id) return;
    snapshot = {
      ...INITIAL_SNAPSHOT,
      activeEntry: entry,
      renderMode: "hd",
      translucentShells: true,
    };
    emit();
  },
  reset() {
    if (snapshot === INITIAL_SNAPSHOT) return;
    snapshot = INITIAL_SNAPSHOT;
    emit();
  },
  setRenderMode(renderMode: "hd" | "atlas") {
    if (snapshot.renderMode === renderMode) return;
    setSnapshot({ renderMode, focusedPartId: null, hoveredPartName: null });
  },
  setLoading(loadingPct: number | null, loadError: string | null = null) {
    if (snapshot.loadingPct === loadingPct && snapshot.loadError === loadError) return;
    setSnapshot({ loadingPct, loadError });
  },
  setParts(parts: HdSubPartInfo[]) {
    setSnapshot({ parts, hiddenPartIds: [], focusedPartId: null, loadingPct: null, loadError: null });
  },
  togglePartVisibility(organId: string) {
    const exists = snapshot.hiddenPartIds.includes(organId);
    const hiddenPartIds = exists
      ? snapshot.hiddenPartIds.filter((id) => id !== organId)
      : [...snapshot.hiddenPartIds, organId];
    setSnapshot({
      hiddenPartIds,
      focusedPartId: !exists && snapshot.focusedPartId === organId ? null : snapshot.focusedPartId,
    });
  },
  showAllParts() {
    if (snapshot.hiddenPartIds.length === 0) return;
    setSnapshot({ hiddenPartIds: [] });
  },
  toggleTranslucentShells() {
    setSnapshot({ translucentShells: !snapshot.translucentShells });
  },
  setFocusedPart(focusedPartId: string | null) {
    if (snapshot.focusedPartId === focusedPartId) return;
    setSnapshot({ focusedPartId });
  },
  setHoveredPartName(hoveredPartName: string | null) {
    if (snapshot.hoveredPartName === hoveredPartName) return;
    setSnapshot({ hoveredPartName });
  },
};

export function getHdDeepDiveSnapshot(): HdDeepDiveSnapshot {
  return snapshot;
}

export function subscribeHdDeepDive(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHdDeepDiveState(): HdDeepDiveSnapshot {
  return useSyncExternalStore(subscribeHdDeepDive, getHdDeepDiveSnapshot, getHdDeepDiveSnapshot);
}
