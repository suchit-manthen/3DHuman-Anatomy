import { create } from "zustand";
import { ANATOMY_SYSTEMS, SYSTEM_MAP } from "../data/systems";
import { getStudyTopicById } from "../data/syllabus";
import type { StudyClarityMode, StudyPinSpec, StudyStep } from "../data/syllabus/types";
import type { StudyVisualRole } from "../scene/materials";
import type { HeartOverlayKind } from "../scene/HeartAnatomicalOverlays";
import { SYSTEM_PROCESSES, resolveProcessSlideTargets } from "../data/systemProcesses";
import { triggerHaptic } from "../utils/haptics";
import type { AtlasManifest, MicroInsetSlug, RegionSlug, ResolvedOrganInfo, SexModel, SystemSlug } from "../data/types";

export type AppMode = "atlas" | "learn" | "licenses";
export type ThemeMode = "light" | "dark";
export type ClipAxis = "none" | "axial" | "sagittal" | "coronal";
export type ViewPreset = "anterior" | "posterior" | "left" | "right" | "superior" | "inferior" | "reset";
export type QualityTier = "high" | "balanced" | "mobile";

export interface CameraGoal {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

export interface AnatomySnapshot {
  visibleSystems: Record<SystemSlug, boolean>;
  systemOpacity: Record<SystemSlug, number>;
  hiddenKeys: string[];
  isolatedKeys: string[];
  ghostOthers: boolean;
  layerDepth: number;
}

export interface AnatomyState extends AnatomySnapshot {
  sex: SexModel;
  mode: AppMode;
  theme: ThemeMode;
  quality: QualityTier;
  manifest: AtlasManifest | null;
  loadedSystems: Partial<Record<SystemSlug, boolean>>;
  loadingProgress: Partial<Record<SystemSlug, number>>;
  selectedOrganId: string | null;
  selectedInfo: ResolvedOrganInfo | null;
  quickCardDismissed: boolean;
  focusRequestOrganId: { organId: string; nonce: number } | null;
  hoveredKey: string | null;
  hoveredName: string | null;
  hoverPos: { x: number; y: number } | null;
  vesselFilter: "all" | "artery" | "vein";
  showInvestingFascia: boolean;
  peelMode: boolean;
  showLabels: boolean;
  clipAxis: ClipAxis;
  clipPosition: number;
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  focusMode: boolean;
  searchOpen: boolean;
  shortcutsOpen: boolean;
  activeInset: MicroInsetSlug | null;
  mobileSheetSnap: "collapsed" | "peek" | "expanded";
  mobileTab: "info" | "systems" | "learn" | "processes" | "lessons";
  activeTourId: string | null;
  activeTourStep: number;
  deepDiveOpen: boolean;
  deepDiveSpinning: boolean;
  preDeepDiveSnapshot: AnatomySnapshot | null;
  activeProcessId: string | null;
  activeProcessStep: number;
  processHighlightIds: string[];
  preProcessSnapshot: AnatomySnapshot | null;
  preProcessSex: SexModel | null;
  preProcessSelectedOrganId: string | null;
  preProcessSelectedInfo: ResolvedOrganInfo | null;
  studyOpen: boolean;
  studyTopicId: string | null;
  studyStepId: string | null;
  studyClarity: StudyClarityMode;
  studyModelUrl: string | null;
  studyOverlayKind: HeartOverlayKind | null;
  studyCutaway: number;
  studyCutawayOrganIds: string[];
  studyRoles: Record<string, StudyVisualRole>;
  studyFocusIds: string[];
  studyPins: StudyPinSpec[];
  studyShowPins: boolean;
  studyHideLabels: boolean;
  studyCameraDir: [number, number, number] | null;
  studyCameraPadding: number | null;
  studyMinDist: number | null;
  studyFrameNonce: number;
  preStudySnapshot: AnatomySnapshot | null;
  preStudySex: SexModel | null;
  quizHighlightIds: string[];
  quizCorrectIds: string[];
  quizWrongId: string | null;
  quizAwaitingPin: boolean;
  cameraGoal: CameraGoal | null;
  cameraStepQueue: { kind: "rotate" | "pitch" | "zoom" | "panX" | "panY"; delta: number; nonce: number } | null;
  undoStack: AnatomySnapshot[];
  redoStack: AnatomySnapshot[];
  announcement: string;

  setSex: (sex: SexModel) => void;
  setMode: (mode: AppMode) => void;
  toggleTheme: () => void;
  setQuality: (q: QualityTier) => void;
  setManifest: (m: AtlasManifest) => void;
  setSystemLoadProgress: (sys: SystemSlug, pct: number | null) => void;
  markSystemLoaded: (sys: SystemSlug) => void;
  selectOrgan: (organId: string | null, info: ResolvedOrganInfo | null, openPanel?: boolean) => void;
  dismissQuickCard: () => void;
  requestFocusOrgan: (organId: string, system?: SystemSlug) => void;
  setHovered: (key: string | null, name: string | null, pos: { x: number; y: number } | null) => void;
  toggleSystem: (slug: SystemSlug) => void;
  setSystemOpacity: (slug: SystemSlug, value: number) => void;
  soloSystem: (slug: SystemSlug) => void;
  setVisibleSystemsDirect: (systems: SystemSlug[]) => void;
  setVesselFilter: (f: "all" | "artery" | "vein") => void;
  toggleInvestingFascia: () => void;
  setLayerDepth: (val: number) => void;
  hideKey: (key: string) => void;
  unhideKey: (key: string) => void;
  isolateKey: (key: string, ghost?: boolean) => void;
  toggleGhostOthers: () => void;
  togglePeelMode: () => void;
  toggleLabels: () => void;
  setClip: (axis: ClipAxis, position?: number) => void;
  setLeftPanelOpen: (v: boolean) => void;
  setRightPanelOpen: (v: boolean) => void;
  toggleFocusMode: () => void;
  setSearchOpen: (v: boolean) => void;
  setShortcutsOpen: (v: boolean) => void;
  setActiveInset: (slug: MicroInsetSlug | null) => void;
  setMobileSheetSnap: (snap: "collapsed" | "peek" | "expanded") => void;
  setMobileTab: (tab: "info" | "systems" | "learn" | "processes" | "lessons") => void;
  setQuizState: (patch: Partial<Pick<AnatomyState, "quizHighlightIds" | "quizCorrectIds" | "quizWrongId" | "quizAwaitingPin">>) => void;
  startTour: (tourId: string | null) => void;
  setTourStep: (step: number) => void;
  enterDeepDive: (organId?: string) => void;
  exitDeepDive: () => void;
  toggleDeepDiveSpin: () => void;
  setDeepDiveSpinning: (spinning: boolean) => void;
  startProcess: (processId: string | null) => void;
  setProcessStep: (step: number) => void;
  openStudyPanel: () => void;
  openStudyTopic: (topicId: string, initialStepId?: string) => void;
  setStudyStep: (stepId: string) => void;
  setStudyClarity: (clarity: StudyClarityMode) => void;
  setStudyCutaway: (value: number) => void;
  setStudyShowPins: (show: boolean) => void;
  setStudyCustomView: (patch: {
    roles: Record<string, StudyVisualRole>;
    focusIds: string[];
    pins?: StudyPinSpec[];
    cameraDir?: [number, number, number];
    cameraPadding?: number;
    minDist?: number;
    hideLabels?: boolean;
  }) => void;
  backToSyllabus: () => void;
  closeStudy: () => void;
  flyTo: (position: [number, number, number], target: [number, number, number]) => void;
  setPresetView: (preset: ViewPreset) => void;
  focusRegion: (slug: RegionSlug, pos: [number, number, number], target: [number, number, number]) => void;
  stepCamera: (kind: "rotate" | "pitch" | "zoom" | "panX" | "panY", delta: number) => void;
  undo: () => void;
  redo: () => void;
  resetScene: () => void;
  announce: (msg: string) => void;
}

export function defaultVisibilityForSex(sex: SexModel): Record<SystemSlug, boolean> {
  return Object.fromEntries(
    ANATOMY_SYSTEMS.map((s) => [s.slug, sex === "female" ? s.defaultVisibleFemale : s.defaultVisibleMale])
  ) as Record<SystemSlug, boolean>;
}

const defaultOpacity = (): Record<SystemSlug, number> =>
  Object.fromEntries(
    ANATOMY_SYSTEMS.map((s) => [
      s.slug,
      s.slug === "integumentary" ? 0.36 : s.slug === "regional" ? 0.34 : 1,
    ])
  ) as Record<SystemSlug, number>;

const capture = (s: AnatomyState): AnatomySnapshot => ({
  visibleSystems: { ...s.visibleSystems },
  systemOpacity: { ...s.systemOpacity },
  hiddenKeys: [...s.hiddenKeys],
  isolatedKeys: [...s.isolatedKeys],
  ghostOthers: s.ghostOthers,
  layerDepth: s.layerDepth,
});

const pushUndo = (s: AnatomyState) => [...s.undoStack.slice(-24), capture(s)];

export function getPresetCamera(sex: SexModel, preset: ViewPreset): { pos: [number, number, number]; target: [number, number, number] } {
  if (sex === "female") {
    // Complete Whole-Body Female composite bounds: y in [0.008..1.63]; target & pullback keep feet clear above A/P/R/L pill on 760px laptops too
    const t: [number, number, number] = [0, 0.68, 0.01];
    switch (preset) {
      case "anterior": return { pos: [0, 0.76, 3.62], target: t };
      case "posterior": return { pos: [0, 0.76, -3.62], target: t };
      case "right": return { pos: [-3.62, 0.76, 0.01], target: t };
      case "left": return { pos: [3.62, 0.76, 0.01], target: t };
      case "superior": return { pos: [0, 3.25, 0.24], target: t };
      case "inferior": return { pos: [0, -1.2, 1.05], target: t };
      default: return { pos: [0.44, 0.8, 3.6], target: t };
    }
  }
  // Z-Anatomy Male Whole-Body bounds: y in [0.009..1.705]; target & pullback keep feet clear above A/P/R/L pill on 760px laptops too
  const t: [number, number, number] = [0, 0.72, 0.01];
  switch (preset) {
    case "anterior": return { pos: [0, 0.8, 3.76], target: t };
    case "posterior": return { pos: [0, 0.8, -3.76], target: t };
    case "right": return { pos: [-3.76, 0.8, 0.01], target: t };
    case "left": return { pos: [3.76, 0.8, 0.01], target: t };
    case "superior": return { pos: [0, 3.4, 0.25], target: t };
    case "inferior": return { pos: [0, -1.25, 1.08], target: t };
    default: return { pos: [0.46, 0.84, 3.74], target: t };
  }
}

function readInitialUrlState() {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.search);
  const sex: SexModel = p.get("sex") === "female" ? "female" : "male";
  const layerRaw = Number(p.get("layer"));
  const layerDepth = Number.isFinite(layerRaw) && p.has("layer") ? Math.min(100, Math.max(0, layerRaw)) : 68;
  const sysParam = p.get("systems");
  let visibleSystems = defaultVisibilityForSex(sex);
  if (sysParam) {
    const allowed = new Set(sysParam.split(","));
    visibleSystems = Object.fromEntries(ANATOMY_SYSTEMS.map((s) => [s.slug, allowed.has(s.slug)])) as Record<SystemSlug, boolean>;
  }
  const hiddenKeys = p.get("hidden") ? p.get("hidden")!.split(",").filter(Boolean) : [];
  const selectedOrganId = p.get("organ") || null;
  return { sex, layerDepth, visibleSystems, hiddenKeys, selectedOrganId } as Partial<AnatomyState>;
}

const EMPTY_STUDY_STATE = {
  studyOpen: false,
  studyTopicId: null as string | null,
  studyStepId: null as string | null,
  studyClarity: "focus" as StudyClarityMode,
  studyModelUrl: null as string | null,
  studyOverlayKind: null as HeartOverlayKind | null,
  studyCutaway: 0,
  studyCutawayOrganIds: [] as string[],
  studyRoles: {} as Record<string, StudyVisualRole>,
  studyFocusIds: [] as string[],
  studyPins: [] as StudyPinSpec[],
  studyShowPins: true,
  studyHideLabels: false,
  studyCameraDir: null as [number, number, number] | null,
  studyCameraPadding: null as number | null,
  studyMinDist: null as number | null,
  preStudySnapshot: null as AnatomySnapshot | null,
  preStudySex: null as SexModel | null,
};

function buildSystemsForStudy(systems: SystemSlug[]): Record<SystemSlug, boolean> {
  const visSet = new Set(systems);
  return Object.fromEntries(
    ANATOMY_SYSTEMS.map((x) => [x.slug, visSet.has(x.slug)])
  ) as Record<SystemSlug, boolean>;
}

function buildStepPatch(step: StudyStep) {
  return {
    studyStepId: step.id,
    studyModelUrl: step.standaloneModelUrl ?? null,
    studyOverlayKind: step.overlayKind ?? null,
    studyCutaway: step.defaultCutaway ?? 0,
    studyCutawayOrganIds: step.cutawayOrganIds ?? [],
    studyRoles: step.roles,
    studyFocusIds: step.focusOrganIds,
    studyPins: step.pins,
    studyHideLabels: false,
    studyCameraDir: step.cameraDir,
    studyCameraPadding: step.cameraPadding ?? 2.3,
    studyMinDist: step.minCameraDist ?? 0.36,
    studyFrameNonce: ++goalCounter,
    selectedOrganId: null,
    selectedInfo: null,
    quickCardDismissed: true,
  };
}

let goalCounter = 1;
const init = readInitialUrlState();
const initSex: SexModel = init.sex ?? "male";

function buildProcessSlidePatch(
  s: AnatomyState,
  processId: string,
  stepIndex: number,
  savePreSnapshot: boolean
): Partial<AnatomyState> {
  const deck = SYSTEM_PROCESSES.find((d) => d.id === processId) ?? SYSTEM_PROCESSES[0];
  const clampedStep = Math.max(0, Math.min(deck.slides.length - 1, stepIndex));
  const slide = deck.slides[clampedStep];
  const targetSex: SexModel = deck.preferredSex ?? s.sex;
  const sexChanged = targetSex !== s.sex;
  const targets = resolveProcessSlideTargets(slide, targetSex);
  const visSet = new Set(slide.visibleSystems);
  const nextVisible = Object.fromEntries(
    ANATOMY_SYSTEMS.map((x) => [x.slug, visSet.has(x.slug)])
  ) as Record<SystemSlug, boolean>;

  return {
    ...(sexChanged ? { sex: targetSex, loadedSystems: {}, loadingProgress: {} } : {}),
    mode: "atlas",
    deepDiveOpen: false,
    activeProcessId: deck.id,
    activeProcessStep: clampedStep,
    preProcessSnapshot: savePreSnapshot ? s.preProcessSnapshot ?? capture(s) : s.preProcessSnapshot,
    preProcessSex: savePreSnapshot ? s.preProcessSex ?? s.sex : s.preProcessSex,
    preProcessSelectedOrganId: savePreSnapshot ? s.preProcessSelectedOrganId ?? s.selectedOrganId : s.preProcessSelectedOrganId,
    preProcessSelectedInfo: savePreSnapshot ? s.preProcessSelectedInfo ?? s.selectedInfo : s.preProcessSelectedInfo,
    // Clear stale selection so previous system's inspector never lingers on a new stage
    selectedOrganId: null,
    selectedInfo: null,
    quickCardDismissed: true,
    visibleSystems: nextVisible,
    hiddenKeys: [],
    isolatedKeys: targets.highlightOrganIds,
    ghostOthers: slide.ghostOthers ?? true,
    processHighlightIds: targets.highlightOrganIds,
    focusRequestOrganId: { organId: targets.focusOrganId, nonce: ++goalCounter },
    announcement: `${deck.shortTitle} stage ${clampedStep + 1} of ${deck.slides.length}: ${slide.title}.`,
  };
}

export const useAnatomyStore = create<AnatomyState>((set) => ({
  sex: initSex,
  mode: "atlas",
  theme: "light",
  quality: "high",
  manifest: null,
  loadedSystems: {},
  loadingProgress: {},
  visibleSystems: init.visibleSystems ?? defaultVisibilityForSex(initSex),
  systemOpacity: defaultOpacity(),
  hiddenKeys: init.hiddenKeys ?? [],
  isolatedKeys: [],
  ghostOthers: false,
  layerDepth: init.layerDepth ?? 68,
  selectedOrganId: init.selectedOrganId ?? null,
  selectedInfo: null,
  quickCardDismissed: false,
  focusRequestOrganId: null,
  hoveredKey: null,
  hoveredName: null,
  hoverPos: null,
  vesselFilter: "all",
  showInvestingFascia: false,
  peelMode: false,
  showLabels: false,
  clipAxis: "none",
  clipPosition: 0.5,
  leftPanelOpen: true,
  rightPanelOpen: true,
  focusMode: false,
  searchOpen: false,
  shortcutsOpen: false,
  activeInset: null,
  mobileSheetSnap: "collapsed",
  mobileTab: "systems",
  activeTourId: null,
  activeTourStep: 0,
  deepDiveOpen: false,
  deepDiveSpinning: true,
  preDeepDiveSnapshot: null,
  activeProcessId: null,
  activeProcessStep: 0,
  processHighlightIds: [],
  preProcessSnapshot: null,
  preProcessSex: null,
  preProcessSelectedOrganId: null,
  preProcessSelectedInfo: null,
  ...EMPTY_STUDY_STATE,
  studyFrameNonce: 0,
  quizHighlightIds: [],
  quizCorrectIds: [],
  quizWrongId: null,
  quizAwaitingPin: false,
  cameraGoal: null,
  cameraStepQueue: null,
  undoStack: [],
  redoStack: [],
  announcement: "",

  setSex: (sex) =>
    set(() => {
      triggerHaptic("medium");
      const cam = getPresetCamera(sex, "reset");
      return {
        sex,
        visibleSystems: defaultVisibilityForSex(sex),
        loadedSystems: {},
        loadingProgress: {},
        hiddenKeys: [],
        isolatedKeys: [],
        ghostOthers: false,
        selectedOrganId: null,
        selectedInfo: null,
        quickCardDismissed: false,
        deepDiveOpen: false,
        preDeepDiveSnapshot: null,
        activeProcessId: null,
        processHighlightIds: [],
        preProcessSnapshot: null,
        preProcessSex: null,
        preProcessSelectedOrganId: null,
        preProcessSelectedInfo: null,
        ...EMPTY_STUDY_STATE,
        hoveredKey: null,
        hoveredName: null,
        cameraGoal: { position: cam.pos, target: cam.target, nonce: ++goalCounter },
        announcement:
          sex === "female"
            ? "Switched to Complete Female Whole-Body Atlas (NIH HRA CC BY 4.0 + Z-Anatomy CC BY-SA 4.0)."
            : "Switched to Male Whole-Body Atlas (Z-Anatomy, CC BY-SA 4.0).",
      };
    }),

  setMode: (mode) =>
    set((s) => {
      triggerHaptic("light");
      return {
      mode,
      ...(mode !== "atlas"
        ? {
            activeProcessId: null,
            processHighlightIds: [],
            ...EMPTY_STUDY_STATE,
          }
        : {}),
      ...(mode === "atlas" && s.mode === "learn"
        ? { quizHighlightIds: [], quizCorrectIds: [], quizWrongId: null, quizAwaitingPin: false }
        : {}),
      announcement: `Entered ${mode === "atlas" ? "3D Atlas" : mode === "learn" ? "Learning Mode" : "Licenses and Attribution"}.`,
    };
    }),

  toggleTheme: () =>
    set((s) => {
      triggerHaptic("light");
      const next = s.theme === "light" ? "dark" : "light";
      if (typeof document !== "undefined") document.documentElement.dataset.theme = next;
      return { theme: next };
    }),

  setQuality: (quality) => set({ quality }),
  setManifest: (manifest) => set({ manifest }),

  setSystemLoadProgress: (sys, pct) =>
    set((s) => {
      const next = { ...s.loadingProgress };
      if (pct === null) delete next[sys];
      else next[sys] = pct;
      return { loadingProgress: next };
    }),

  markSystemLoaded: (sys) =>
    set((s) => {
      const nextProg = { ...s.loadingProgress };
      delete nextProg[sys];
      return { loadedSystems: { ...s.loadedSystems, [sys]: true }, loadingProgress: nextProg };
    }),

  selectOrgan: (organId, info, openPanel = true) =>
    set((s) => {
      if (organId) triggerHaptic("light");
      return {
      selectedOrganId: organId,
      selectedInfo: info,
      quickCardDismissed: false,
      rightPanelOpen: openPanel && organId ? true : s.rightPanelOpen,
      mobileSheetSnap: openPanel && organId ? "peek" : s.mobileSheetSnap,
      mobileTab: openPanel && organId ? "info" : s.mobileTab,
      announcement: info ? `Selected ${info.displayName}. Quick card and Inspector updated.` : "Selection cleared.",
    };
    }),

  dismissQuickCard: () => set({ quickCardDismissed: true }),

  requestFocusOrgan: (organId, system) =>
    set((s) => ({
      visibleSystems: system ? { ...s.visibleSystems, [system]: true } : s.visibleSystems,
      hiddenKeys: s.hiddenKeys.filter((k) => k !== organId),
      focusRequestOrganId: { organId, nonce: ++goalCounter },
    })),

  setHovered: (hoveredKey, hoveredName, hoverPos) => set({ hoveredKey, hoveredName, hoverPos }),

  toggleSystem: (slug) =>
    set((s) => {
      triggerHaptic("light");
      const nextVal = !s.visibleSystems[slug];
      return {
        undoStack: pushUndo(s),
        redoStack: [],
        visibleSystems: { ...s.visibleSystems, [slug]: nextVal },
        isolatedKeys: [],
        announcement: `${SYSTEM_MAP[slug].name} ${nextVal ? "shown" : "hidden"}.`,
      };
    }),

  setSystemOpacity: (slug, value) =>
    set((s) => ({
      systemOpacity: { ...s.systemOpacity, [slug]: Math.max(0.05, Math.min(1, value)) },
      visibleSystems: value > 0.05 ? { ...s.visibleSystems, [slug]: true } : s.visibleSystems,
    })),

  soloSystem: (slug) =>
    set((s) => {
      triggerHaptic("medium");
      return {
      undoStack: pushUndo(s),
      redoStack: [],
      visibleSystems: Object.fromEntries(ANATOMY_SYSTEMS.map((x) => [x.slug, x.slug === slug])) as Record<SystemSlug, boolean>,
      isolatedKeys: [],
      ghostOthers: false,
      announcement: `Soloed ${SYSTEM_MAP[slug].name}.`,
    };
    }),

  setVisibleSystemsDirect: (systems) =>
    set((s) => {
      const setKeys = new Set(systems);
      return {
        undoStack: pushUndo(s),
        redoStack: [],
        visibleSystems: Object.fromEntries(ANATOMY_SYSTEMS.map((x) => [x.slug, setKeys.has(x.slug)])) as Record<SystemSlug, boolean>,
        isolatedKeys: [],
      };
    }),

  setVesselFilter: (vesselFilter) => set({ vesselFilter }),
  toggleInvestingFascia: () => set((s) => ({ showInvestingFascia: !s.showInvestingFascia })),

  setLayerDepth: (val) =>
    set((s) => {
      const clamped = Math.max(0, Math.min(100, val));
      const available = new Set(s.manifest?.systems.map((x) => x.system) ?? ANATOMY_SYSTEMS.map((x) => x.slug));
      const nextVis = { ...s.visibleSystems };
      for (const sys of ANATOMY_SYSTEMS) {
        if (!available.has(sys.slug)) {
          nextVis[sys.slug] = false;
        } else {
          nextVis[sys.slug] = sys.defaultLayerOrder <= clamped;
        }
      }
      return { layerDepth: clamped, visibleSystems: nextVis };
    }),

  hideKey: (key) =>
    set((s) => {
      triggerHaptic("warning");
      return {
      undoStack: pushUndo(s),
      redoStack: [],
      hiddenKeys: s.hiddenKeys.includes(key) ? s.hiddenKeys : [...s.hiddenKeys, key],
      selectedOrganId: s.selectedOrganId === key ? null : s.selectedOrganId,
      selectedInfo: s.selectedOrganId === key ? null : s.selectedInfo,
      announcement: `Hid structure. Press Ctrl+Z to undo.`,
    };
    }),

  unhideKey: (key) =>
    set((s) => ({
      undoStack: pushUndo(s),
      redoStack: [],
      hiddenKeys: s.hiddenKeys.filter((k) => k !== key),
    })),

  isolateKey: (key, ghost = false) =>
    set((s) => {
      triggerHaptic("light");
      return {
      undoStack: pushUndo(s),
      redoStack: [],
      isolatedKeys: s.isolatedKeys.length === 1 && s.isolatedKeys[0] === key && s.ghostOthers === ghost ? [] : [key],
      ghostOthers: ghost,
      hiddenKeys: s.hiddenKeys.filter((k) => k !== key),
      announcement: ghost ? `Ghosting surroundings around selection.` : `Isolated selected structure.`,
    };
    }),

  toggleGhostOthers: () =>
    set((s) => ({
      ghostOthers: !s.ghostOthers,
      isolatedKeys: !s.ghostOthers && s.selectedOrganId ? [s.selectedOrganId] : s.isolatedKeys,
    })),

  togglePeelMode: () =>
    set((s) => {
      triggerHaptic("light");
      return {
      peelMode: !s.peelMode,
      announcement: `Peel mode ${!s.peelMode ? "enabled: click any mesh to hide it" : "disabled"}.`,
    };
    }),

  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

  setClip: (clipAxis, position) =>
    set((s) => ({ clipAxis, clipPosition: position !== undefined ? position : s.clipPosition })),

  setLeftPanelOpen: (leftPanelOpen) => set({ leftPanelOpen }),
  setRightPanelOpen: (rightPanelOpen) => set({ rightPanelOpen }),
  toggleFocusMode: () =>
    set((s) => {
      const next = !s.focusMode;
      return { focusMode: next, leftPanelOpen: !next, rightPanelOpen: !next };
    }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setActiveInset: (activeInset) => set({ activeInset }),
  setMobileSheetSnap: (mobileSheetSnap) => set({ mobileSheetSnap }),
  setMobileTab: (mobileTab) => set({ mobileTab }),
  setQuizState: (patch) => set(patch),
  startTour: (activeTourId) => set({ activeTourId, activeTourStep: 0 }),
  setTourStep: (activeTourStep) => set({ activeTourStep }),

  enterDeepDive: (organId) =>
    set((s) => {
      const targetId = organId ?? s.selectedOrganId;
      if (!targetId) return s;
      triggerHaptic("medium");
      const reduced =
        typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const snapshot = s.preDeepDiveSnapshot ?? capture(s);
      const targetOrgan = s.manifest?.organs.find((o) => o.organ_id === targetId);
      const targetSys = targetOrgan?.system ?? s.selectedInfo?.system;
      return {
        mode: "atlas",
        activeProcessId: null,
        processHighlightIds: [],
        ...EMPTY_STUDY_STATE,
        preDeepDiveSnapshot: snapshot,
        deepDiveOpen: true,
        deepDiveSpinning: !reduced,
        visibleSystems: targetSys ? { ...s.visibleSystems, [targetSys]: true } : s.visibleSystems,
        hiddenKeys: s.hiddenKeys.filter((k) => k !== targetId),
        isolatedKeys: [targetId],
        ghostOthers: false,
        focusRequestOrganId: { organId: targetId, nonce: ++goalCounter },
        announcement: `Entered Deep Dive studio view for ${targetOrgan?.name_en ?? s.selectedInfo?.displayName ?? targetId}. Press Escape to return.`,
      };
    }),

  exitDeepDive: () =>
    set((s) => {
      if (!s.deepDiveOpen) return s;
      triggerHaptic("light");
      const restored = s.preDeepDiveSnapshot;
      const cam = getPresetCamera(s.sex, "reset");
      return {
        ...(restored ?? {}),
        deepDiveOpen: false,
        deepDiveSpinning: false,
        preDeepDiveSnapshot: null,
        cameraGoal: { position: cam.pos, target: cam.target, nonce: ++goalCounter },
        announcement: "Returned to full body atlas.",
      };
    }),

  toggleDeepDiveSpin: () => set((s) => ({ deepDiveSpinning: !s.deepDiveSpinning })),
  setDeepDiveSpinning: (deepDiveSpinning) => set({ deepDiveSpinning }),

  startProcess: (processId) =>
    set((s) => {
      if (!processId) {
        if (s.activeProcessId) triggerHaptic("light");
        const restored = s.preProcessSnapshot;
        const restoreSex = s.preProcessSex ?? s.sex;
        const sexChanged = restoreSex !== s.sex;
        const cam = getPresetCamera(restoreSex, "reset");
        return {
          ...(restored ?? { isolatedKeys: [], ghostOthers: false }),
          sex: restoreSex,
          ...(sexChanged ? { loadedSystems: {}, loadingProgress: {} } : {}),
          selectedOrganId: s.preProcessSelectedOrganId,
          selectedInfo: s.preProcessSelectedInfo,
          focusRequestOrganId: null,
          quickCardDismissed: true,
          activeProcessId: null,
          activeProcessStep: 0,
          processHighlightIds: [],
          preProcessSnapshot: null,
          preProcessSex: null,
          preProcessSelectedOrganId: null,
          preProcessSelectedInfo: null,
          cameraGoal: { position: cam.pos, target: cam.target, nonce: ++goalCounter },
          announcement: "Exited process slideshow.",
        };
      }
      triggerHaptic("medium");
      return {
        ...buildProcessSlidePatch(s, processId, 0, true),
        ...EMPTY_STUDY_STATE,
      };
    }),

  setProcessStep: (step) =>
    set((s) => {
      if (!s.activeProcessId) return s;
      triggerHaptic("light");
      return buildProcessSlidePatch(s, s.activeProcessId, step, false);
    }),

  openStudyPanel: () =>
    set(() => {
      triggerHaptic("light");
      return {
        mode: "atlas",
        deepDiveOpen: false,
        activeProcessId: null,
        processHighlightIds: [],
        studyOpen: true,
        rightPanelOpen: true,
        mobileTab: "lessons",
        mobileSheetSnap: "peek",
        announcement: "Opened MBBS Study syllabus.",
      };
    }),

  openStudyTopic: (topicId, initialStepId) =>
    set((s) => {
      const topic = getStudyTopicById(topicId);
      if (!topic) return s;
      const step =
        (initialStepId ? topic.steps.find((st) => st.id === initialStepId) : undefined) ??
        topic.steps.find((st) => st.id === topic.defaultStepId) ??
        topic.steps[0];
      if (!step) return s;

      triggerHaptic("medium");
      const sexChanged = s.sex !== "male";
      const clarity: StudyClarityMode = s.studyTopicId === topic.id ? s.studyClarity : "focus";
      const neededSystems = clarity === "xray" ? topic.xraySystems : topic.systems;

      return {
        ...(sexChanged ? { sex: "male" as SexModel, loadedSystems: {}, loadingProgress: {} } : {}),
        mode: "atlas",
        deepDiveOpen: false,
        activeProcessId: null,
        processHighlightIds: [],
        preProcessSnapshot: null,
        preProcessSex: null,
        preProcessSelectedOrganId: null,
        preProcessSelectedInfo: null,
        preStudySnapshot: s.preStudySnapshot ?? capture(s),
        preStudySex: s.preStudySex ?? s.sex,
        studyOpen: true,
        studyTopicId: topic.id,
        studyClarity: clarity,
        studyShowPins: true,
        visibleSystems: buildSystemsForStudy(neededSystems),
        hiddenKeys: [],
        isolatedKeys: [],
        ghostOthers: false,
        ...buildStepPatch(step),
        rightPanelOpen: true,
        mobileTab: "lessons",
        mobileSheetSnap: "peek",
        announcement: `Opened MBBS topic: ${topic.title} (${topic.cbmeCodes.join(", ")}).`,
      };
    }),

  setStudyStep: (stepId) =>
    set((s) => {
      const topic = getStudyTopicById(s.studyTopicId);
      const step = topic?.steps.find((st) => st.id === stepId);
      if (!topic || !step) return s;
      triggerHaptic("light");
      return {
        ...buildStepPatch(step),
        announcement: `Viewing ${step.title}.`,
      };
    }),

  setStudyClarity: (clarity) =>
    set((s) => {
      const topic = getStudyTopicById(s.studyTopicId);
      if (!topic) return { studyClarity: clarity };
      triggerHaptic("light");
      const neededSystems = clarity === "xray" ? topic.xraySystems : topic.systems;
      return {
        studyClarity: clarity,
        visibleSystems: buildSystemsForStudy(neededSystems),
        announcement: `Switched 3D study view clarity to ${clarity}.`,
      };
    }),

  setStudyCutaway: (value) =>
    set({ studyCutaway: Math.max(0, Math.min(1, value)) }),

  setStudyShowPins: (studyShowPins) => set({ studyShowPins }),

  setStudyCustomView: (patch) =>
    set((s) => {
      if (!s.studyTopicId) return s;
      return {
        studyStepId: null,
        studyModelUrl: null,
        studyOverlayKind: null,
        studyCutaway: 0,
        studyCutawayOrganIds: [],
        studyRoles: patch.roles,
        studyFocusIds: patch.focusIds,
        studyPins: patch.pins ?? [],
        studyHideLabels: patch.hideLabels ?? false,
        studyCameraDir: patch.cameraDir ?? s.studyCameraDir ?? [0.28, 0.14, 0.95],
        studyCameraPadding: patch.cameraPadding ?? 2.35,
        studyMinDist: patch.minDist ?? 0.36,
        studyFrameNonce: ++goalCounter,
        selectedOrganId: null,
        selectedInfo: null,
        quickCardDismissed: true,
      };
    }),

  backToSyllabus: () =>
    set((s) => {
      if (!s.studyTopicId) return { studyOpen: true };
      triggerHaptic("light");
      const restored = s.preStudySnapshot;
      const restoreSex = s.preStudySex ?? s.sex;
      const sexChanged = restoreSex !== s.sex;
      const cam = getPresetCamera(restoreSex, "reset");
      return {
        ...(restored ?? { isolatedKeys: [], ghostOthers: false }),
        sex: restoreSex,
        ...(sexChanged ? { loadedSystems: {}, loadingProgress: {} } : {}),
        ...EMPTY_STUDY_STATE,
        studyOpen: true,
        rightPanelOpen: true,
        mobileTab: "lessons",
        cameraGoal: { position: cam.pos, target: cam.target, nonce: ++goalCounter },
        announcement: "Returned to MBBS syllabus index.",
      };
    }),

  closeStudy: () =>
    set((s) => {
      if (!s.studyOpen && !s.studyTopicId) return s;
      triggerHaptic("light");
      const hadTopic = Boolean(s.studyTopicId);
      const restored = s.preStudySnapshot;
      const restoreSex = s.preStudySex ?? s.sex;
      const sexChanged = restoreSex !== s.sex;
      const cam = getPresetCamera(restoreSex, "reset");
      return {
        ...(hadTopic && restored ? restored : {}),
        ...(hadTopic ? { sex: restoreSex } : {}),
        ...(hadTopic && sexChanged ? { loadedSystems: {}, loadingProgress: {} } : {}),
        ...EMPTY_STUDY_STATE,
        mobileTab: "systems",
        ...(hadTopic ? { cameraGoal: { position: cam.pos, target: cam.target, nonce: ++goalCounter } } : {}),
        announcement: "Closed MBBS study panel and returned to 3D atlas.",
      };
    }),

  flyTo: (position, target) => set({ cameraGoal: { position, target, nonce: ++goalCounter } }),

  setPresetView: (preset) =>
    set((s) => {
      const p = getPresetCamera(s.sex, preset);
      return { cameraGoal: { position: p.pos, target: p.target, nonce: ++goalCounter } };
    }),

  focusRegion: (_slug, position, target) => set({ cameraGoal: { position, target, nonce: ++goalCounter } }),
  stepCamera: (kind, delta) => set({ cameraStepQueue: { kind, delta, nonce: ++goalCounter } }),

  undo: () =>
    set((s) => {
      if (!s.undoStack.length) return s;
      const prev = s.undoStack[s.undoStack.length - 1];
      return {
        ...prev,
        undoStack: s.undoStack.slice(0, -1),
        redoStack: [...s.redoStack.slice(-24), capture(s)],
        announcement: "Undid visibility change.",
      };
    }),

  redo: () =>
    set((s) => {
      if (!s.redoStack.length) return s;
      const next = s.redoStack[s.redoStack.length - 1];
      return {
        ...next,
        undoStack: [...s.undoStack.slice(-24), capture(s)],
        redoStack: s.redoStack.slice(0, -1),
        announcement: "Redid visibility change.",
      };
    }),

  resetScene: () =>
    set((s) => {
      triggerHaptic("light");
      const cam = getPresetCamera(s.sex, "reset");
      return {
        visibleSystems: defaultVisibilityForSex(s.sex),
        systemOpacity: defaultOpacity(),
        hiddenKeys: [],
        isolatedKeys: [],
        ghostOthers: false,
        layerDepth: 68,
        vesselFilter: "all",
        peelMode: false,
        clipAxis: "none",
        clipPosition: 0.5,
        selectedOrganId: null,
        selectedInfo: null,
        quickCardDismissed: false,
        deepDiveOpen: false,
        preDeepDiveSnapshot: null,
        activeProcessId: null,
        processHighlightIds: [],
        preProcessSnapshot: null,
        preProcessSex: null,
        preProcessSelectedOrganId: null,
        preProcessSelectedInfo: null,
        ...EMPTY_STUDY_STATE,
        cameraGoal: { position: cam.pos, target: cam.target, nonce: ++goalCounter },
        announcement: "Scene and camera reset.",
      };
    }),

  announce: (announcement) => set({ announcement }),
}));

export function syncUrlWithState(state: AnatomyState) {
  if (typeof window === "undefined") return;
  const p = new URLSearchParams();
  p.set("sex", state.sex);
  p.set("layer", String(Math.round(state.layerDepth)));
  const activeSystems = ANATOMY_SYSTEMS.filter((s) => state.visibleSystems[s.slug]).map((s) => s.slug);
  if (activeSystems.length > 0 && activeSystems.length < ANATOMY_SYSTEMS.length) {
    p.set("systems", activeSystems.join(","));
  }
  if (state.hiddenKeys.length > 0) p.set("hidden", state.hiddenKeys.slice(0, 40).join(","));
  if (state.selectedOrganId) p.set("organ", state.selectedOrganId);
  const next = `${window.location.pathname}?${p.toString()}`;
  if (next !== `${window.location.pathname}${window.location.search}`) {
    window.history.replaceState(null, "", next);
  }
}
