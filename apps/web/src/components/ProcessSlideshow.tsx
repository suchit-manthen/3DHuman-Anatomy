import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Microscope,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { SYSTEM_PROCESSES, resolveProcessSlideTargets } from "../data/systemProcesses";
import type { MicroInsetSlug } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";

const INSET_SHORT_LABELS: Record<MicroInsetSlug, string> = {
  alveolus: "Alveolus View",
  "capillary-bed": "Capillary View",
  nephron: "Nephron View",
  "skin-strata": "Skin Strata",
  "lymph-node": "Lymph Node",
};

export function ProcessSlideshow() {
  const [autoPlay, setAutoPlay] = useState(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  const activeProcessStep = useAnatomyStore((s) => s.activeProcessStep);
  const sex = useAnatomyStore((s) => s.sex);
  const startProcess = useAnatomyStore((s) => s.startProcess);
  const setProcessStep = useAnatomyStore((s) => s.setProcessStep);
  const enterDeepDive = useAnatomyStore((s) => s.enterDeepDive);
  const setActiveInset = useAnatomyStore((s) => s.setActiveInset);

  const deck = SYSTEM_PROCESSES.find((d) => d.id === activeProcessId) ?? SYSTEM_PROCESSES[0];
  const safeStep = Math.min(activeProcessStep, deck.slides.length - 1);
  const slide = deck.slides[safeStep] ?? deck.slides[0];
  const progressPct = ((safeStep + 1) / deck.slides.length) * 100;

  // Reset interval whenever step changes so manual Next/Prev gives a fresh full 5.5s reading window
  useEffect(() => {
    if (!autoPlay || !activeProcessId) return;
    const id = window.setInterval(() => {
      const cur = useAnatomyStore.getState().activeProcessStep;
      const next = cur + 1 >= deck.slides.length ? 0 : cur + 1;
      setProcessStep(next);
    }, 5500);
    return () => window.clearInterval(id);
  }, [autoPlay, activeProcessId, activeProcessStep, deck.slides.length, setProcessStep]);

  // Escape & Arrow keyboard navigation (App.tsx defers these keys while activeProcessId is set)
  useEffect(() => {
    if (!activeProcessId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setAutoPlay(false);
        startProcess(null);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (safeStep + 1 < deck.slides.length) setProcessStep(safeStep + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (safeStep > 0) setProcessStep(safeStep - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeProcessId, safeStep, deck.slides.length, setProcessStep, startProcess]);

  if (!activeProcessId) return null;

  const { focusOrganId } = resolveProcessSlideTargets(slide, sex);

  const handleSlidePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSlidePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current || e.pointerType === "mouse") return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && safeStep + 1 < deck.slides.length) {
        setProcessStep(safeStep + 1);
      } else if (dx > 0 && safeStep > 0) {
        setProcessStep(safeStep - 1);
      }
    }
  };

  return (
    <section
      aria-label={`Interactive process slideshow: ${deck.title}`}
      className="atlas-card-enter pointer-events-auto absolute bottom-[56px] left-2 right-2 z-30 mx-auto max-w-[780px] overflow-hidden rounded-xl border sm:bottom-[62px] sm:left-3 sm:right-3"
      style={{
        background: "var(--surface-panel)",
        borderColor: "var(--border-strong)",
        boxShadow: "0 18px 40px -14px rgba(10, 18, 28, 0.34), 0 4px 12px rgba(10, 18, 28, 0.12)",
      }}
    >
      {/* Top Progress Hairline */}
      <div className="h-[3px] w-full" style={{ background: "var(--surface-subtle)" }}>
        <div
          className="h-full transition-[width] duration-300 ease-out"
          style={{ width: `${progressPct}%`, background: deck.accentHex }}
        />
      </div>

      {/* System Switcher Strip — Wraps cleanly on >=640px; smooth scrollbar-free snap carousel on mobile; Close pinned */}
      <div
        className="flex items-start gap-2 border-b px-2.5 py-1.5 sm:items-center"
        style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
      >
        <div
          className="no-scrollbar flex min-w-0 flex-1 snap-x snap-proximity items-center gap-1 overflow-x-auto sm:flex-wrap sm:overflow-visible"
          role="tablist"
          aria-label="Body system processes"
        >
          {SYSTEM_PROCESSES.map((p) => {
            const active = p.id === deck.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setAutoPlay(false);
                  startProcess(p.id);
                }}
                className="touch-target-y inline-flex shrink-0 snap-start items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium"
                style={{
                  borderColor: active ? p.accentHex : "transparent",
                  background: active ? "var(--surface-elevated)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: p.accentHex }} />
                {p.shortTitle === "Female Repro" ? (
                  <>
                    <span className="sm:hidden">Repro</span>
                    <span className="hidden sm:inline">{p.shortTitle}</span>
                  </>
                ) : (
                  p.shortTitle
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setAutoPlay(false);
            startProcess(null);
          }}
          aria-label="Close process slideshow"
          title="Exit Processes (Esc)"
          className="touch-target-sm flex h-9 w-9 shrink-0 items-center justify-center rounded-md border hover:opacity-80 sm:h-7 sm:w-7"
          style={{
            borderColor: "var(--border-strong)",
            background: "var(--surface-panel)",
            color: "var(--text-primary)",
          }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Stage Flow Pills */}
      <div
        className="thin-scroll flex flex-wrap items-center gap-1 border-b px-2.5 py-1.5"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        {deck.slides.map((st, idx) => {
          const isCurrent = idx === safeStep;
          const isVisited = idx < safeStep;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setProcessStep(idx)}
              className="touch-target-sm inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-medium sm:text-[11px]"
              style={{
                borderColor: isCurrent ? deck.accentHex : isVisited ? "var(--border-strong)" : "var(--border-hairline)",
                background: isCurrent ? `${deck.accentHex}22` : isVisited ? "var(--surface-subtle)" : "transparent",
                color: isCurrent ? "var(--text-primary)" : isVisited ? "var(--text-secondary)" : "var(--text-muted)",
              }}
            >
              {st.stageLabel}
            </button>
          );
        })}
      </div>

      {/* Active Slide Content — Swipe left/right on touchscreens to navigate stages */}
      <div
        onPointerDown={handleSlidePointerDown}
        onPointerUp={handleSlidePointerUp}
        className="thin-scroll grid max-h-[218px] gap-2 overflow-y-auto px-3.5 py-2 md:max-h-none md:grid-cols-[1.15fr_1fr] md:gap-3 md:py-2.5"
        style={{ touchAction: "pan-y" }}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide" style={{ color: deck.accentHex }}>
            <span>
              Stage {safeStep + 1} / {deck.slides.length}
            </span>
            <span style={{ color: "var(--text-muted)" }}>·</span>
            <span style={{ color: "var(--text-muted)" }}>{deck.shortTitle}</span>
          </div>
          <h3 className="text-[14px] font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
            {slide.title}
          </h3>
          <p className="text-[11px] leading-snug sm:leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {slide.summary}
          </p>
        </div>

        <ul className="space-y-1 text-[11px] leading-snug" style={{ color: "var(--text-primary)" }}>
          {slide.mechanismBullets.map((b, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: deck.accentHex }} />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Playback & Action Footer */}
      <div
        className="flex flex-wrap items-center justify-between gap-1.5 border-t px-2.5 py-1.5 sm:px-3"
        style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safeStep === 0}
            onClick={() => setProcessStep(safeStep - 1)}
            className="touch-target-y inline-flex h-9 items-center gap-0.5 rounded border px-2.5 text-[11px] font-medium disabled:opacity-40 sm:h-7 sm:px-2"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)", color: "var(--text-primary)" }}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="touch-target-y inline-flex h-9 items-center gap-1 rounded border px-2.5 text-[11px] font-medium sm:h-7 sm:px-2"
            style={{
              borderColor: autoPlay ? deck.accentHex : "var(--border-hairline)",
              background: autoPlay ? `${deck.accentHex}1f` : "var(--surface-panel)",
              color: "var(--text-primary)",
            }}
          >
            {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoPlay ? "Pause" : "Auto-Play"}
          </button>
          <button
            type="button"
            onClick={() => setProcessStep(safeStep + 1 >= deck.slides.length ? 0 : safeStep + 1)}
            className="touch-target-y inline-flex h-9 items-center gap-0.5 rounded px-3 text-[11px] font-semibold text-white sm:h-7 sm:px-2.5"
            style={{ background: deck.accentHex }}
          >
            {safeStep + 1 >= deck.slides.length ? "Restart" : "Next"}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {slide.microInset && (
            <button
              type="button"
              onClick={() => setActiveInset(slide.microInset!)}
              className="touch-target-y inline-flex h-9 items-center gap-1 rounded border px-2.5 text-[11px] font-medium sm:h-7 sm:px-2"
              style={{ borderColor: deck.accentHex, background: `${deck.accentHex}18`, color: "var(--text-primary)" }}
            >
              <Microscope className="h-3.5 w-3.5" style={{ color: deck.accentHex }} />
              {INSET_SHORT_LABELS[slide.microInset]}
            </button>
          )}
          <button
            type="button"
            aria-label="Deep dive active organ"
            title="Deep dive active organ"
            onClick={() => {
              setAutoPlay(false);
              enterDeepDive(focusOrganId);
            }}
            className="touch-target-sm inline-flex h-9 min-w-[36px] items-center justify-center gap-1 rounded border px-2.5 text-[11px] font-medium sm:h-7 sm:min-w-0 sm:px-2"
            style={{ borderColor: "var(--border-strong)", background: "var(--surface-panel)", color: "var(--text-primary)" }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: deck.accentHex }} />
            <span className="hidden sm:inline">Deep Dive</span>
          </button>
        </div>
      </div>
    </section>
  );
}
