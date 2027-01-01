import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeft,
  PanelRight,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Share2,
  Sparkles,
  Sun,
  Tag,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { STUDY_TOURS } from "./data/systems";
import { AnatomyViewport } from "./scene/AnatomyViewport";
import { DeepDiveStudio } from "./components/DeepDiveStudio";
import { InspectorPanel } from "./components/InspectorPanel";
import { LearnPanel } from "./components/LearnPanel";
import { LicensesView } from "./components/LicensesView";
import { MicroAnatomyModal } from "./components/MicroAnatomyModal";
import { ProcessSlideshow } from "./components/ProcessSlideshow";
import { QuickStructureCard } from "./components/QuickStructureCard";
import { QuickSystemRail } from "./components/QuickSystemRail";
import { SearchModal } from "./components/SearchModal";
import { StudyPanel } from "./components/StudyPanel";
import { SystemsPanel } from "./components/SystemsPanel";
import { ViewportBreadcrumbs } from "./components/ViewportBreadcrumbs";
import { syncUrlWithState, useAnatomyStore, type ClipAxis } from "./store/useAnatomyStore";
import { triggerHaptic } from "./utils/haptics";

type ViewportClass = "mobile" | "tablet" | "desktop-compact" | "desktop-wide";

function classifyViewport(width: number): ViewportClass {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  if (width < 1280) return "desktop-compact";
  return "desktop-wide";
}

function useViewportClass(): ViewportClass {
  const [cls, setCls] = useState<ViewportClass>(() =>
    typeof window !== "undefined" ? classifyViewport(window.innerWidth) : "desktop-wide"
  );
  useEffect(() => {
    const update = () => setCls(classifyViewport(window.innerWidth));
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return cls;
}

export function App() {
  const vp = useViewportClass();
  const isMobile = vp === "mobile";
  const isTablet = vp === "tablet";
  const isCompactDesktop = vp === "desktop-compact";

  const [pinAttempt, setPinAttempt] = useState<{ organId: string; nonce: number } | null>(null);
  const [deckVersion, setDeckVersion] = useState(0);
  const [shareToast, setShareToast] = useState(false);
  const [sheetDragDelta, setSheetDragDelta] = useState(0);
  const leftDrawerSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const rightDrawerSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const sheetDragRef = useRef<{ y: number; active: boolean; didSwipe: boolean } | null>(null);

  const sex = useAnatomyStore((s) => s.sex);
  const setSex = useAnatomyStore((s) => s.setSex);
  const mode = useAnatomyStore((s) => s.mode);
  const setMode = useAnatomyStore((s) => s.setMode);
  const theme = useAnatomyStore((s) => s.theme);
  const toggleTheme = useAnatomyStore((s) => s.toggleTheme);
  const quality = useAnatomyStore((s) => s.quality);
  const setQuality = useAnatomyStore((s) => s.setQuality);
  const manifest = useAnatomyStore((s) => s.manifest);
  const leftPanelOpen = useAnatomyStore((s) => s.leftPanelOpen);
  const rightPanelOpen = useAnatomyStore((s) => s.rightPanelOpen);
  const setLeftPanelOpen = useAnatomyStore((s) => s.setLeftPanelOpen);
  const setRightPanelOpen = useAnatomyStore((s) => s.setRightPanelOpen);
  const focusMode = useAnatomyStore((s) => s.focusMode);
  const toggleFocusMode = useAnatomyStore((s) => s.toggleFocusMode);
  const layerDepth = useAnatomyStore((s) => s.layerDepth);
  const setLayerDepth = useAnatomyStore((s) => s.setLayerDepth);
  const peelMode = useAnatomyStore((s) => s.peelMode);
  const togglePeelMode = useAnatomyStore((s) => s.togglePeelMode);
  const showLabels = useAnatomyStore((s) => s.showLabels);
  const toggleLabels = useAnatomyStore((s) => s.toggleLabels);
  const clipAxis = useAnatomyStore((s) => s.clipAxis);
  const clipPosition = useAnatomyStore((s) => s.clipPosition);
  const setClip = useAnatomyStore((s) => s.setClip);
  const undo = useAnatomyStore((s) => s.undo);
  const redo = useAnatomyStore((s) => s.redo);
  const undoCount = useAnatomyStore((s) => s.undoStack.length);
  const redoCount = useAnatomyStore((s) => s.redoStack.length);
  const resetScene = useAnatomyStore((s) => s.resetScene);
  const setSearchOpen = useAnatomyStore((s) => s.setSearchOpen);
  const shortcutsOpen = useAnatomyStore((s) => s.shortcutsOpen);
  const setShortcutsOpen = useAnatomyStore((s) => s.setShortcutsOpen);
  const activeInset = useAnatomyStore((s) => s.activeInset);
  const setActiveInset = useAnatomyStore((s) => s.setActiveInset);
  const setPresetView = useAnatomyStore((s) => s.setPresetView);
  const stepCamera = useAnatomyStore((s) => s.stepCamera);
  const announcement = useAnatomyStore((s) => s.announcement);
  const mobileSheetSnap = useAnatomyStore((s) => s.mobileSheetSnap);
  const setMobileSheetSnap = useAnatomyStore((s) => s.setMobileSheetSnap);
  const mobileTab = useAnatomyStore((s) => s.mobileTab);
  const setMobileTab = useAnatomyStore((s) => s.setMobileTab);
  const activeTourId = useAnatomyStore((s) => s.activeTourId);
  const activeTourStep = useAnatomyStore((s) => s.activeTourStep);
  const setTourStep = useAnatomyStore((s) => s.setTourStep);
  const startTour = useAnatomyStore((s) => s.startTour);
  const setVisibleSystemsDirect = useAnatomyStore((s) => s.setVisibleSystemsDirect);
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);
  const flyTo = useAnatomyStore((s) => s.flyTo);
  const selectedOrganId = useAnatomyStore((s) => s.selectedOrganId);
  const selectedInfo = useAnatomyStore((s) => s.selectedInfo);
  const quickCardDismissed = useAnatomyStore((s) => s.quickCardDismissed);
  const dismissQuickCard = useAnatomyStore((s) => s.dismissQuickCard);
  const hideKey = useAnatomyStore((s) => s.hideKey);
  const isolateKey = useAnatomyStore((s) => s.isolateKey);
  const deepDiveOpen = useAnatomyStore((s) => s.deepDiveOpen);
  const enterDeepDive = useAnatomyStore((s) => s.enterDeepDive);
  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  const startProcess = useAnatomyStore((s) => s.startProcess);
  const studyOpen = useAnatomyStore((s) => s.studyOpen);
  const studyTopicId = useAnatomyStore((s) => s.studyTopicId);
  const openStudyPanel = useAnatomyStore((s) => s.openStudyPanel);
  const closeStudy = useAnatomyStore((s) => s.closeStudy);
  const quizAwaitingPin = useAnatomyStore((s) => s.quizAwaitingPin);

  const runViewTransition = (fn: () => void) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (typeof doc.startViewTransition === "function") {
      doc.startViewTransition(fn);
    } else {
      fn();
    }
  };

  // Only collapse into overlay drawers below 1024px (tablets) — laptops (>=1024px) ALWAYS stay open!
  useEffect(() => {
    if (isTablet) {
      setLeftPanelOpen(false);
      setRightPanelOpen(false);
    } else if (!isMobile && !focusMode) {
      setLeftPanelOpen(true);
      setRightPanelOpen(true);
    }
  }, [isTablet, isMobile, focusMode, setLeftPanelOpen, setRightPanelOpen]);

  useEffect(() => {
    const unsub = useAnatomyStore.subscribe((state) => syncUrlWithState(state));
    return unsub;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (typing) return;
      // Let ProcessSlideshow exclusively own Escape / Left / Right when open (no double-firing!)
      const processOpen = Boolean(useAnatomyStore.getState().activeProcessId);
      if (processOpen && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Escape")) {
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setShortcutsOpen(false);
        setActiveInset(null);
        const st = useAnatomyStore.getState();
        if (st.studyTopicId) {
          st.backToSyllabus();
        } else if (st.studyOpen) {
          st.closeStudy();
        } else if (st.selectedOrganId && !st.deepDiveOpen && !st.quizAwaitingPin) {
          st.selectOrgan(null, null, false);
        }
      } else if (e.key.toLowerCase() === "r") {
        resetScene();
      } else if (e.key.toLowerCase() === "f") {
        toggleFocusMode();
      } else if (e.key.toLowerCase() === "p") {
        togglePeelMode();
      } else if (e.key.toLowerCase() === "h") {
        const k = useAnatomyStore.getState().selectedOrganId;
        if (k) useAnatomyStore.getState().hideKey(k);
      } else if (e.key.toLowerCase() === "i") {
        const k = useAnatomyStore.getState().selectedOrganId;
        if (k) useAnatomyStore.getState().isolateKey(k, false);
      } else if (e.key.toLowerCase() === "x") {
        useAnatomyStore.getState().toggleGhostOthers();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key === "[") {
        setLayerDepth(layerDepth - 10);
      } else if (e.key === "]") {
        setLayerDepth(layerDepth + 10);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepCamera(e.shiftKey ? "panX" : "rotate", e.shiftKey ? -0.14 : -0.22);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepCamera(e.shiftKey ? "panX" : "rotate", e.shiftKey ? 0.14 : 0.22);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        stepCamera(e.shiftKey ? "panY" : "pitch", e.shiftKey ? 0.14 : -0.18);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepCamera(e.shiftKey ? "panY" : "pitch", e.shiftKey ? -0.14 : 0.18);
      } else if (e.key === "+" || e.key === "=") {
        stepCamera("zoom", -0.2);
      } else if (e.key === "-") {
        stepCamera("zoom", 0.2);
      } else if (e.key === "1") setPresetView("anterior");
      else if (e.key === "2") setPresetView("posterior");
      else if (e.key === "3") setPresetView("right");
      else if (e.key === "4") setPresetView("left");
      else if (e.key === "5") setPresetView("superior");
      else if (e.key === "6") setPresetView("inferior");
      else if (e.key === "?") setShortcutsOpen(!shortcutsOpen);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [layerDepth, redo, resetScene, setActiveInset, setLayerDepth, setPresetView, setSearchOpen, setShortcutsOpen, shortcutsOpen, stepCamera, toggleFocusMode, togglePeelMode, undo]);

  const activeTour = activeTourId ? STUDY_TOURS.find((t) => t.id === activeTourId) : null;
  const tourStepObj = activeTour?.steps[activeTourStep];

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2000);
    } catch {
      // Clipboard denied cleanly ignored
    }
  };

  const leftWidth = isCompactDesktop ? "w-[244px]" : "w-[268px]";
  const rightWidth = isTablet ? "w-[320px]" : isCompactDesktop ? "w-[272px]" : "w-[336px]";

  const handleDrawerPointerDown = (
    side: "left" | "right",
    e: ReactPointerEvent<HTMLElement>
  ) => {
    if (!isTablet || e.pointerType === "mouse") return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    const ref = side === "left" ? leftDrawerSwipeRef : rightDrawerSwipeRef;
    ref.current = { x: e.clientX, y: e.clientY };
  };

  const handleDrawerPointerUp = (
    side: "left" | "right",
    e: ReactPointerEvent<HTMLElement>
  ) => {
    const ref = side === "left" ? leftDrawerSwipeRef : rightDrawerSwipeRef;
    if (!isTablet || !ref.current || e.pointerType === "mouse") return;
    const dx = e.clientX - ref.current.x;
    const dy = e.clientY - ref.current.y;
    ref.current = null;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (side === "left" && dx < -58) {
        triggerHaptic("light");
        setLeftPanelOpen(false);
      } else if (side === "right" && dx > 58) {
        triggerHaptic("light");
        setRightPanelOpen(false);
      }
    }
  };

  const handleSheetPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    sheetDragRef.current = { y: e.clientY, active: true, didSwipe: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  };

  const handleSheetPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!sheetDragRef.current?.active) return;
    const dy = e.clientY - sheetDragRef.current.y;
    if (Math.abs(dy) > 4) setSheetDragDelta(dy);
  };

  const handleSheetPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const state = sheetDragRef.current;
    if (!state) return;
    const dy = e.clientY - state.y;
    setSheetDragDelta(0);
    if (dy < -32) {
      state.didSwipe = true;
      triggerHaptic("light");
      setMobileSheetSnap(mobileSheetSnap === "collapsed" ? "peek" : "expanded");
    } else if (dy > 32) {
      state.didSwipe = true;
      triggerHaptic("light");
      setMobileSheetSnap(mobileSheetSnap === "expanded" ? "peek" : "collapsed");
    } else {
      state.didSwipe = false;
    }
    state.active = false;
  };

  const baseSheetHeight = activeProcessId
    ? "52px"
    : mobileSheetSnap === "collapsed"
      ? "68px"
      : mobileSheetSnap === "peek"
        ? "50dvh"
        : "76dvh";

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden" style={{ background: "var(--surface-canvas-a)", color: "var(--text-primary)" }}>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Top Clinical Navigation Bar */}
      <header
        className="z-30 flex h-12 shrink-0 items-center justify-between gap-1.5 border-b px-2.5 sm:gap-2 sm:px-3"
        style={{
          background: "var(--surface-panel)",
          borderColor: "var(--border-hairline)",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="var(--accent)" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="5" r="2.2" />
              <path d="M12 7.5v8M8.5 10.5L12 9.5l3.5 1M9.5 21l2.5-5.5 2.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="truncate text-sm font-semibold tracking-tight">Corpus Atlas</span>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-8 w-48 items-center gap-2 rounded-md border px-2.5 text-xs lg:flex xl:w-72"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-muted)" }}
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 truncate text-left">
              Search {(manifest?.organs.length ?? 3478).toLocaleString()} structures...
            </span>
            <kbd className="rounded border px-1 py-0.5 text-[10px]" style={{ borderColor: "var(--border-strong)" }}>
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Center controls: Male / Female switcher */}
        <div
          className="inline-flex shrink-0 rounded-md border p-0.5 text-xs font-medium"
          role="group"
          aria-label="Reference body sex"
          style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
        >
          {(["male", "female"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSex(s)}
              className="touch-target-sm rounded border px-2.5 py-1 capitalize"
              style={{
                background: sex === s ? "var(--surface-elevated)" : "transparent",
                borderColor: sex === s ? "var(--border-strong)" : "transparent",
                color: sex === s ? "var(--text-primary)" : "var(--text-muted)",
                boxShadow: sex === s ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              }}
            >
              {isMobile ? (s === "male" ? "M" : "F") : s}
            </button>
          ))}
        </div>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
            className="touch-target-sm flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
          >
            <Search className="h-4 w-4" />
          </button>

          <nav
            className="hidden items-center gap-0.5 rounded-md border p-0.5 text-xs font-medium sm:flex"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
          >
            {(
              [
                ["atlas", "Atlas"],
                ["learn", "Learn"],
                ["licenses", "Licenses"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  if (studyOpen) closeStudy();
                  setMode(m);
                }}
                className="touch-target-sm rounded border px-2.5 py-1"
                style={{
                  background: mode === m && !activeProcessId && !studyOpen ? "var(--surface-elevated)" : "transparent",
                  borderColor: mode === m && !activeProcessId && !studyOpen ? "var(--border-strong)" : "transparent",
                  color: mode === m && !activeProcessId && !studyOpen ? "var(--text-primary)" : "var(--text-muted)",
                  boxShadow: mode === m && !activeProcessId && !studyOpen ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => runViewTransition(() => startProcess(activeProcessId ? null : "respiratory"))}
              className="touch-target-sm rounded border px-2.5 py-1"
              style={{
                background: activeProcessId ? "var(--accent-tint)" : "transparent",
                borderColor: activeProcessId ? "var(--accent)" : "transparent",
                color: activeProcessId ? "var(--accent)" : "var(--text-muted)",
              }}
            >
              Processes
            </button>
            <button
              type="button"
              onClick={() =>
                runViewTransition(() => {
                  if (studyOpen) closeStudy();
                  else openStudyPanel();
                })
              }
              aria-pressed={studyOpen}
              className="touch-target-sm inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-semibold"
              style={{
                background: studyOpen ? "var(--accent)" : "transparent",
                borderColor: studyOpen ? "var(--accent)" : "transparent",
                color: studyOpen ? "#ffffff" : "var(--text-secondary)",
              }}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Lessons</span>
            </button>
          </nav>

          {/* Render Quality Toggle (High N8AO vs Lite) */}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setQuality(quality === "high" ? "balanced" : quality === "balanced" ? "mobile" : "high")}
              title={`Rendering quality: ${quality === "high" ? "High (N8AO + MSAA)" : quality === "balanced" ? "Balanced (Half-Res N8AO)" : "Lite (No Post-FX)"}`}
              aria-label="Cycle render quality"
              className="touch-target-sm hidden h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-medium lg:inline-flex"
              style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: quality === "high" ? "var(--accent)" : "var(--text-muted)" }} />
              <span className="capitalize">{quality === "mobile" ? "Lite" : quality}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="touch-target-sm flex h-9 w-9 items-center justify-center rounded-md border lg:h-8 lg:w-8"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            className="touch-target-sm hidden h-8 w-8 items-center justify-center rounded-md border md:flex"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      {mode === "licenses" ? (
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            className="flex shrink-0 items-center border-b px-3 py-2 sm:hidden"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}
          >
            <button
              type="button"
              onClick={() => setMode("atlas")}
              className="touch-target-y inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--surface-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Atlas
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <LicensesView />
          </div>
        </main>
      ) : (
        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Persistent QuickSystemRail when left drawer is closed on desktop/tablet */}
          {!isMobile && !deepDiveOpen && !leftPanelOpen && <QuickSystemRail />}

          {/* Tap-outside backdrop to dismiss Tablet overlay drawers cleanly */}
          {isTablet && !deepDiveOpen && (leftPanelOpen || rightPanelOpen) && (
            <div
              aria-hidden="true"
              onClick={() => {
                triggerHaptic("light");
                setLeftPanelOpen(false);
                setRightPanelOpen(false);
              }}
              className="absolute inset-0 z-30 bg-black/25 backdrop-blur-[1px]"
            />
          )}

          {/* Left Rail: docked on desktop (>=1024px), swipeable z-40 overlay drawer on tablet (768-1023px) */}
          {!isMobile && !deepDiveOpen && leftPanelOpen && (
            <aside
              onPointerDown={(e) => handleDrawerPointerDown("left", e)}
              onPointerUp={(e) => handleDrawerPointerUp("left", e)}
              className={`atlas-panel-smooth h-full ${leftWidth} shrink-0 border-r ${isTablet ? "absolute left-0 top-0 z-40" : "z-20"}`}
              style={{
                background: "var(--surface-panel)",
                borderColor: "var(--border-hairline)",
                boxShadow: isTablet ? "var(--shadow-float)" : "none",
                touchAction: isTablet ? "pan-y" : undefined,
              }}
              aria-label="Anatomy navigation"
            >
              <SystemsPanel />
            </aside>
          )}

          {/* Center 3D Viewport */}
          <div className="relative min-w-0 flex-1">
            <AnatomyViewport
              isMobile={isMobile}
              onPinClick={(organId) => setPinAttempt({ organId, nonce: Date.now() })}
            />

            {!deepDiveOpen && !(isTablet && (leftPanelOpen || rightPanelOpen)) && <ViewportBreadcrumbs />}

            {/* Floating Crisp Quick-Info Card on structure selection (hidden when tablet Inspector overlays it) */}
            {!isMobile &&
              !(isTablet && rightPanelOpen) &&
              !deepDiveOpen &&
              !activeProcessId &&
              !studyTopicId &&
              !quizAwaitingPin &&
              !quickCardDismissed &&
              selectedOrganId &&
              selectedInfo && (
                <QuickStructureCard
                  info={selectedInfo}
                  onOpenDeepDive={() => runViewTransition(() => enterDeepDive(selectedOrganId))}
                  onHide={() => hideKey(selectedOrganId)}
                  onIsolate={() => isolateKey(selectedOrganId, false)}
                  onClose={dismissQuickCard}
                />
              )}

            {/* Interactive System Process Slideshow Overlay */}
            {!deepDiveOpen && activeProcessId && <ProcessSlideshow />}

            {/* Guided Study Tour banner */}
            {activeTour && tourStepObj && (
              <div
                className="absolute inset-x-3 top-12 z-20 mx-auto max-w-md rounded-md border p-3"
                style={{ background: "var(--surface-panel)", borderColor: "var(--accent)", boxShadow: "var(--shadow-float)" }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                      {activeTour.title} · Step {activeTourStep + 1}/{activeTour.steps.length}
                    </div>
                    <div className="text-sm font-semibold">{tourStepObj.title}</div>
                    <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                      {tourStepObj.caption}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startTour(null)}
                    aria-label="Close study tour"
                    className="flex h-6 w-6 items-center justify-center rounded"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex justify-between">
                  <button
                    type="button"
                    disabled={activeTourStep === 0}
                    onClick={() => {
                      const prev = activeTourStep - 1;
                      setTourStep(prev);
                      const st = activeTour.steps[prev];
                      setVisibleSystemsDirect(st.visibleSystems);
                      requestFocusOrgan(st.organId, st.visibleSystems[0]);
                      if (st.camera) flyTo(st.camera.pos, st.camera.target);
                    }}
                    className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs disabled:opacity-40"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={activeTourStep + 1 >= activeTour.steps.length}
                    onClick={() => {
                      const nxt = activeTourStep + 1;
                      setTourStep(nxt);
                      const st = activeTour.steps[nxt];
                      setVisibleSystemsDirect(st.visibleSystems);
                      requestFocusOrgan(st.organId, st.visibleSystems[0]);
                      if (st.camera) flyTo(st.camera.pos, st.camera.target);
                    }}
                    className="inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-xs font-medium text-white disabled:opacity-40"
                    style={{ background: "var(--accent)" }}
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Desktop/Tablet Panel Toggle Handles (z-50 sits cleanly above z-40 overlay drawers) */}
            {!isMobile && !deepDiveOpen && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setLeftPanelOpen(!leftPanelOpen);
                  }}
                  aria-label="Toggle systems drawer"
                  aria-expanded={leftPanelOpen}
                  className="touch-target-sm absolute top-3 z-50 flex h-8 w-8 items-center justify-center rounded-md border"
                  style={{
                    left: isTablet && leftPanelOpen ? "276px" : "12px",
                    background: "var(--surface-panel)",
                    borderColor: "var(--border-hairline)",
                    boxShadow: "var(--shadow-float)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <PanelLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setRightPanelOpen(!rightPanelOpen);
                  }}
                  aria-label="Toggle inspector drawer"
                  aria-expanded={rightPanelOpen}
                  className="touch-target-sm absolute top-3 z-50 flex h-8 w-8 items-center justify-center rounded-md border"
                  style={{
                    right: isTablet && rightPanelOpen ? "328px" : "12px",
                    background: "var(--surface-panel)",
                    borderColor: "var(--border-hairline)",
                    boxShadow: "var(--shadow-float)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <PanelRight className="h-4 w-4" />
                </button>
              </>
            )}

            {/* Floating WCAG 2.5.7 Non-Drag View & Orientation Controls */}
            {!deepDiveOpen && !activeProcessId && (
            <div
              className={`absolute z-20 flex ${
                isMobile ? "right-2.5 top-3 flex-col" : "bottom-[68px] left-1/2 -translate-x-1/2 flex-row"
              } items-center gap-0.5 rounded-md border p-1`}
              style={{
                background: "var(--surface-panel)",
                borderColor: "var(--border-hairline)",
                boxShadow: "var(--shadow-float)",
              }}
              aria-label="Camera orientation and zoom controls"
            >
              {!isMobile && (
                <>
                  {(
                    [
                      ["anterior", "A", "Anterior view (1)"],
                      ["posterior", "P", "Posterior view (2)"],
                      ["right", "R", "Right lateral view (3)"],
                      ["left", "L", "Left lateral view (4)"],
                    ] as const
                  ).map(([preset, short, title]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPresetView(preset)}
                      title={title}
                      className="flex h-7 w-7 items-center justify-center rounded text-xs font-semibold hover:opacity-80"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {short}
                    </button>
                  ))}
                  <span className="mx-1 h-4 w-px" style={{ background: "var(--border-hairline)" }} />
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  stepCamera("rotate", -0.35);
                }}
                aria-label="Rotate left"
                title="Rotate left (Arrow Left)"
                className="touch-target-sm flex h-9 w-9 items-center justify-center rounded hover:opacity-80 md:h-7 md:w-7"
                style={{ color: "var(--text-secondary)" }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  stepCamera("rotate", 0.35);
                }}
                aria-label="Rotate right"
                title="Rotate right (Arrow Right)"
                className="touch-target-sm flex h-9 w-9 items-center justify-center rounded hover:opacity-80 md:h-7 md:w-7"
                style={{ color: "var(--text-secondary)" }}
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  stepCamera("zoom", -0.18);
                }}
                aria-label="Zoom in"
                title="Zoom in (+)"
                className="touch-target-sm flex h-9 w-9 items-center justify-center rounded hover:opacity-80 md:h-7 md:w-7"
                style={{ color: "var(--text-secondary)" }}
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  stepCamera("zoom", 0.18);
                }}
                aria-label="Zoom out"
                title="Zoom out (-)"
                className="touch-target-sm flex h-9 w-9 items-center justify-center rounded hover:opacity-80 md:h-7 md:w-7"
                style={{ color: "var(--text-secondary)" }}
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetScene}
                aria-label="Reset camera and layers"
                title="Reset scene (R)"
                className="touch-target-sm flex h-9 items-center justify-center rounded px-2 text-xs font-medium hover:opacity-80 md:h-7"
                style={{ color: "var(--accent)" }}
              >
                Reset
              </button>
            </div>
            )}

            {/* Desktop Bottom Layer Depth + Clipping + Action Dock */}
            {!isMobile && !deepDiveOpen && (
              <div
                className="thin-scroll absolute inset-x-0 bottom-0 z-20 flex h-[54px] items-center justify-between gap-2 overflow-x-auto whitespace-nowrap border-t px-2.5"
                style={{ background: "var(--surface-panel)", borderColor: "var(--border-hairline)" }}
              >
                <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
                  <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--text-muted)" }} />
                  <span className="hidden shrink-0 text-xs font-medium xl:inline" style={{ color: "var(--text-secondary)" }}>
                    Depth
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={layerDepth}
                    onChange={(e) => setLayerDepth(Number(e.target.value))}
                    aria-label="Anatomical layer depth from skeleton to superficial layers"
                    className="clinical-slider w-16 xl:w-28"
                  />
                  <span className="w-7 shrink-0 text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                    {Math.round(layerDepth)}%
                  </span>

                  <span className="h-4 w-px shrink-0" style={{ background: "var(--border-hairline)" }} />

                  <div className="flex shrink-0 items-center gap-1">
                    <Scissors className="h-3.5 w-3.5 shrink-0" style={{ color: clipAxis !== "none" ? "var(--accent)" : "var(--text-muted)" }} />
                    <select
                      value={clipAxis}
                      onChange={(e) => setClip(e.target.value as ClipAxis)}
                      aria-label="Cross-section clipping plane"
                      className="shrink-0 whitespace-nowrap rounded border bg-transparent px-1 py-1 text-xs outline-none"
                      style={{ borderColor: "var(--border-hairline)", color: "var(--text-primary)" }}
                    >
                      <option value="none">No Slice</option>
                      <option value="axial">Axial</option>
                      <option value="sagittal">Sagittal</option>
                      <option value="coronal">Coronal</option>
                    </select>
                    {clipAxis !== "none" && (
                      <input
                        type="range"
                        min={0.05}
                        max={0.95}
                        step={0.01}
                        value={clipPosition}
                        onChange={(e) => setClip(clipAxis, Number(e.target.value))}
                        aria-label="Cross-section slice position"
                        className="clinical-slider w-14 xl:w-20"
                      />
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={togglePeelMode}
                    className="rounded border px-2 py-1 text-xs font-medium"
                    style={{
                      borderColor: peelMode ? "var(--accent)" : "var(--border-hairline)",
                      background: peelMode ? "var(--accent-tint)" : "transparent",
                      color: peelMode ? "var(--accent)" : "var(--text-secondary)",
                    }}
                    title="Click meshes to hide (P)"
                  >
                    Peel
                  </button>
                  <button
                    type="button"
                    onClick={toggleLabels}
                    aria-label="Toggle anatomical labels"
                    title="Toggle labels"
                    className="touch-target-sm inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium"
                    style={{
                      borderColor: showLabels ? "var(--accent)" : "var(--border-hairline)",
                      background: showLabels ? "var(--accent-tint)" : "transparent",
                      color: showLabels ? "var(--accent)" : "var(--text-secondary)",
                    }}
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">Labels</span>
                  </button>
                  <button
                    type="button"
                    disabled={undoCount === 0}
                    onClick={undo}
                    aria-label="Undo"
                    className="flex h-7 w-7 items-center justify-center rounded border disabled:opacity-35"
                    style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={redoCount === 0}
                    onClick={redo}
                    aria-label="Redo"
                    className="flex h-7 w-7 items-center justify-center rounded border disabled:opacity-35"
                    style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
                  >
                    <Redo2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    title="Copy shareable link"
                    aria-label="Share"
                    className="inline-flex h-7 items-center justify-center gap-1 rounded border px-1.5 text-xs font-medium xl:px-2"
                    style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">{shareToast ? "Copied" : "Share"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleFocusMode}
                    aria-label="Toggle focus mode"
                    title="Focus mode (F)"
                    className="flex h-7 w-7 items-center justify-center rounded border"
                    style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
                  >
                    {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Rail: docked on desktop (>=1024px), swipeable z-40 overlay drawer on tablet (768-1023px) */}
          {!isMobile && !deepDiveOpen && rightPanelOpen && (
            <aside
              onPointerDown={(e) => handleDrawerPointerDown("right", e)}
              onPointerUp={(e) => handleDrawerPointerUp("right", e)}
              className={`atlas-panel-smooth h-full ${rightWidth} shrink-0 border-l ${isTablet ? "absolute right-0 top-0 z-40" : "z-20"}`}
              style={{
                background: "var(--surface-panel)",
                borderColor: "var(--border-hairline)",
                boxShadow: isTablet ? "var(--shadow-float)" : "none",
                touchAction: isTablet ? "pan-y" : undefined,
              }}
              aria-label={studyOpen ? "MBBS anatomy study panel" : mode === "learn" ? "Learning and quiz panel" : "Structure inspector"}
            >
              {studyOpen ? (
                <StudyPanel onAddedToFsrs={() => setDeckVersion((v) => v + 1)} />
              ) : mode === "learn" ? (
                <LearnPanel
                  pinAttempt={pinAttempt}
                  deckVersion={deckVersion}
                  onDeckChange={() => setDeckVersion((v) => v + 1)}
                />
              ) : (
                <InspectorPanel onAddedToFsrs={() => setDeckVersion((v) => v + 1)} />
              )}
            </aside>
          )}

          {/* Mobile Canvas-First Bottom Sheet (swipeable handle, smooth height snap, 0 horizontal overflow) */}
          {isMobile && !deepDiveOpen && (
            <div
              className={`fixed inset-x-0 bottom-0 z-30 flex w-full max-w-full flex-col overflow-hidden rounded-t-xl border-t ${
                sheetDragDelta === 0 ? "transition-[height] duration-200 ease-out" : ""
              }`}
              style={{
                background: "var(--surface-panel)",
                borderColor: "var(--border-strong)",
                boxShadow: "var(--shadow-float)",
                height:
                  sheetDragDelta === 0 || activeProcessId
                    ? baseSheetHeight
                    : `clamp(68px, calc(${baseSheetHeight} - ${sheetDragDelta}px), 80dvh)`,
                paddingBottom: "env(safe-area-inset-bottom)",
              }}
            >
              {!activeProcessId && (
                <button
                  type="button"
                  onPointerDown={handleSheetPointerDown}
                  onPointerMove={handleSheetPointerMove}
                  onPointerUp={handleSheetPointerUp}
                  onPointerCancel={() => {
                    setSheetDragDelta(0);
                    if (sheetDragRef.current) sheetDragRef.current.active = false;
                  }}
                  onClick={() => {
                    if (sheetDragRef.current?.didSwipe) {
                      sheetDragRef.current.didSwipe = false;
                      return;
                    }
                    triggerHaptic("light");
                    setMobileSheetSnap(
                      mobileSheetSnap === "collapsed" ? "peek" : mobileSheetSnap === "peek" ? "expanded" : "collapsed"
                    );
                  }}
                  aria-label="Toggle or drag bottom sheet height"
                  className="flex min-h-[20px] shrink-0 cursor-grab flex-col items-center justify-center py-2.5 active:cursor-grabbing"
                  style={{ touchAction: "none" }}
                >
                  <span className="h-1 w-11 rounded-full" style={{ background: "var(--border-strong)" }} />
                </button>
              )}

              {!activeProcessId && mobileSheetSnap !== "collapsed" && (
                <div className="min-h-0 flex-1 overflow-hidden">
                  {mobileTab === "lessons" && <StudyPanel onAddedToFsrs={() => setDeckVersion((v) => v + 1)} />}
                  {mobileTab === "systems" && <SystemsPanel />}
                  {mobileTab === "info" && <InspectorPanel onAddedToFsrs={() => setDeckVersion((v) => v + 1)} />}
                  {mobileTab === "learn" && (
                    <LearnPanel
                      pinAttempt={pinAttempt}
                      deckVersion={deckVersion}
                      onDeckChange={() => setDeckVersion((v) => v + 1)}
                    />
                  )}
                </div>
              )}

              <div
                className="grid h-12 w-full max-w-full shrink-0 grid-cols-5 overflow-hidden border-t text-[10px] font-medium"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    startProcess(null);
                    if (studyOpen) closeStudy();
                    setMobileTab("systems");
                    setMobileSheetSnap("peek");
                    setMode("atlas");
                  }}
                  className="flex min-w-0 flex-col items-center justify-center gap-0.5"
                  style={{ color: !activeProcessId && !studyOpen && mobileTab === "systems" ? "var(--accent)" : "var(--text-muted)" }}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Systems</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    startProcess(null);
                    if (studyOpen) closeStudy();
                    setMobileTab("info");
                    setMobileSheetSnap("peek");
                    setMode("atlas");
                  }}
                  className="flex min-w-0 flex-col items-center justify-center gap-0.5"
                  style={{ color: !activeProcessId && !studyOpen && mobileTab === "info" ? "var(--accent)" : "var(--text-muted)" }}
                >
                  <Tag className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    if (studyOpen) {
                      closeStudy();
                    } else {
                      openStudyPanel();
                    }
                  }}
                  className="flex min-w-0 flex-col items-center justify-center gap-0.5 font-semibold"
                  style={{
                    color: studyOpen ? "var(--accent)" : "var(--text-muted)",
                    background: studyOpen ? "var(--accent-tint)" : "transparent",
                  }}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Lessons</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (studyOpen) closeStudy();
                    setMobileTab("processes");
                    setMobileSheetSnap("collapsed");
                    startProcess(activeProcessId ? null : "respiratory");
                  }}
                  className="flex min-w-0 flex-col items-center justify-center gap-0.5"
                  style={{ color: activeProcessId ? "var(--accent)" : "var(--text-muted)" }}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Process</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    startProcess(null);
                    if (studyOpen) closeStudy();
                    setMobileTab("learn");
                    setMobileSheetSnap("peek");
                    setMode("learn");
                  }}
                  className="flex min-w-0 flex-col items-center justify-center gap-0.5"
                  style={{ color: !activeProcessId && !studyOpen && mobileTab === "learn" ? "var(--accent)" : "var(--text-muted)" }}
                >
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Learn</span>
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {deepDiveOpen && <DeepDiveStudio onAddedToFsrs={() => setDeckVersion((v) => v + 1)} />}
      <SearchModal />
      {activeInset && <MicroAnatomyModal slug={activeInset} onClose={() => setActiveInset(null)} />}

      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border p-5"
            style={{ background: "var(--surface-panel)", borderColor: "var(--border-strong)", boxShadow: "var(--shadow-float)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-base font-semibold">Keyboard Shortcuts</h2>
              <button type="button" onClick={() => setShortcutsOpen(false)} aria-label="Close shortcuts" className="p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ["Ctrl+K / /", "Search 3,742 structures"],
                ["H", "Hide selected structure"],
                ["I", "Isolate selected structure"],
                ["X", "Ghost surroundings"],
                ["P", "Toggle Peel mode"],
                ["Ctrl+Z", "Undo visibility"],
                ["[ / ]", "Layer depth down/up"],
                ["1–6", "Anatomical views"],
                ["Arrow Keys", "Orbit (Shift: Pan)"],
                ["Scroll Wheel", "Zoom to cursor"],
                ["Dbl-Click BG", "Re-frame full body"],
                ["+ / -", "Zoom in / out"],
                ["F", "Focus mode"],
                ["R", "Reset view & layers"],
              ].map(([k, desc]) => (
                <div key={k} className="flex items-center justify-between gap-2 rounded border px-2 py-1.5" style={{ borderColor: "var(--border-hairline)" }}>
                  <span style={{ color: "var(--text-secondary)" }}>{desc}</span>
                  <kbd className="shrink-0 font-mono text-[10px] font-semibold">{k}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
