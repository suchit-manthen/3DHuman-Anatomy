import { useEffect, useState } from "react";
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

  const activeProcessId = useAnatomyStore((s) => s.activeProcessId);
  const activeProcessStep = useAnatomyStore((s) => s.activeProcessStep);
  const sex = useAnatomyStore((s) => s.sex);
  const startProcess = useAnatomyStore((s) => s.startProcess);
  const setProcessStep = useAnatomyStore((s) => s.setProcessStep);
  const enterDeepDive = useAnatomyStore((s) => s.enterDeepDive);
  const setActiveInset = useAnatomyStore((s) => s.setActiveInset);

  const deck = SYSTEM_PROCESSES.find((d) => d.id === activeProcessId) ?? SYSTEM_PROCESSES[0];
  const slide = deck.slides[Math.min(activeProcessStep, deck.slides.length - 1)] ?? deck.slides[0];

  // Auto-advance timer (WCAG 2.2.2 user-controlled, stops cleanly on Pause or Exit)
  useEffect(() => {
    if (!autoPlay || !activeProcessId) return;
    const id = window.setInterval(() => {
      const cur = useAnatomyStore.getState().activeProcessStep;
      const next = cur + 1 >= deck.slides.length ? 0 : cur + 1;
      setProcessStep(next);
    }, 5500);
    return () => window.clearInterval(id);
  }, [autoPlay, activeProcessId, deck.slides.length, setProcessStep]);

  // Escape & Arrow keyboard navigation
  useEffect(() => {
    if (!activeProcessId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") {
        setAutoPlay(false);
        startProcess(null);
      } else if (e.key === "ArrowRight") {
        if (activeProcessStep + 1 < deck.slides.length) setProcessStep(activeProcessStep + 1);
      } else if (e.key === "ArrowLeft") {
        if (activeProcessStep > 0) setProcessStep(activeProcessStep - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeProcessId, activeProcessStep, deck.slides.length, setProcessStep, startProcess]);

  if (!activeProcessId) return null;

  const { focusOrganId } = resolveProcessSlideTargets(slide, sex);

  return (
    <section
      aria-label={`Interactive process slideshow: ${deck.title}`}
      className="atlas-card-enter pointer-events-auto absolute bottom-[64px] left-3 right-3 z-30 mx-auto max-w-[780px] overflow-hidden rounded-xl border"
      style={{
        background: "var(--surface-panel)",
        borderColor: "var(--border-strong)",
        boxShadow: "0 20px 44px -14px rgba(10, 18, 28, 0.34), 0 4px 12px rgba(10, 18, 28, 0.14)",
      }}
    >
      {/* System Switcher Strip */}
      <div
        className="thin-scroll flex items-center justify-between gap-2 overflow-x-auto border-b px-3 py-2"
        style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
      >
        <div className="flex shrink-0 items-center gap-1" role="tablist" aria-label="Body system processes">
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
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  borderColor: active ? "var(--accent)" : "transparent",
                  background: active ? "var(--surface-elevated)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: p.accentHex }} />
                {p.shortTitle}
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
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border hover:opacity-80"
          style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Stage Flow Stepper */}
      <div
        className="thin-scroll flex items-center gap-1 overflow-x-auto border-b px-3 py-1.5"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        {deck.slides.map((st, idx) => {
          const isCurrent = idx === activeProcessStep;
          const isVisited = idx < activeProcessStep;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setProcessStep(idx)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
              style={{
                borderColor: isCurrent ? "#f59e0b" : isVisited ? "var(--accent)" : "var(--border-hairline)",
                background: isCurrent ? "rgba(245, 158, 11, 0.14)" : isVisited ? "var(--accent-tint)" : "transparent",
                color: isCurrent ? "var(--text-primary)" : isVisited ? "var(--accent)" : "var(--text-muted)",
              }}
            >
              <span>{st.stageLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Active Slide Content */}
      <div className="grid gap-3 px-4 py-3 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
            <span>
              Stage {activeProcessStep + 1} of {deck.slides.length}
            </span>
            <span style={{ color: "var(--text-muted)" }}>·</span>
            <span style={{ color: "var(--text-muted)" }}>{deck.shortTitle} Pathway</span>
          </div>
          <h3 className="text-[15px] font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
            {slide.title}
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {slide.summary}
          </p>
        </div>

        <div className="space-y-1.5">
          <ul className="space-y-1 text-[11px] leading-snug" style={{ color: "var(--text-primary)" }}>
            {slide.mechanismBullets.map((b, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "#f59e0b" }} />
                <span>{b}</span>
              </li>
            ))}
          </ul>
          {slide.clinicalTip && (
            <p className="rounded border px-2 py-1 text-[11px]" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-secondary)" }}>
              <strong>Clinical note:</strong> {slide.clinicalTip}
            </p>
          )}
        </div>
      </div>

      {/* Playback & Action Footer */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2"
        style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activeProcessStep === 0}
            onClick={() => setProcessStep(activeProcessStep - 1)}
            className="inline-flex h-7 items-center gap-1 rounded border px-2.5 text-xs font-medium disabled:opacity-40"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)", color: "var(--text-primary)" }}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="inline-flex h-7 items-center gap-1 rounded border px-2.5 text-xs font-medium"
            style={{
              borderColor: autoPlay ? "var(--accent)" : "var(--border-hairline)",
              background: autoPlay ? "var(--accent-tint)" : "var(--surface-panel)",
              color: autoPlay ? "var(--accent)" : "var(--text-primary)",
            }}
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPlay ? "Pause" : "Auto-Play"}
          </button>
          <button
            type="button"
            onClick={() => setProcessStep(activeProcessStep + 1 >= deck.slides.length ? 0 : activeProcessStep + 1)}
            className="inline-flex h-7 items-center gap-1 rounded px-3 text-xs font-semibold text-white"
            style={{ background: "var(--accent)" }}
          >
            {activeProcessStep + 1 >= deck.slides.length ? "Restart" : "Next Stage"}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {slide.microInset && (
            <button
              type="button"
              onClick={() => setActiveInset(slide.microInset!)}
              className="inline-flex h-7 items-center gap-1 rounded border px-2.5 text-xs font-medium"
              style={{ borderColor: "var(--accent)", background: "var(--accent-tint)", color: "var(--accent)" }}
            >
              <Microscope className="h-3.5 w-3.5" />
              {INSET_SHORT_LABELS[slide.microInset]}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false);
              enterDeepDive(focusOrganId);
            }}
            className="inline-flex h-7 items-center gap-1 rounded border px-2.5 text-xs font-medium"
            style={{ borderColor: "var(--border-strong)", background: "var(--surface-panel)", color: "var(--text-primary)" }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: "#f59e0b" }} />
            Deep Dive Organ
          </button>
        </div>
      </div>
    </section>
  );
}
