import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Link2,
  Microscope,
  Pause,
  Play,
  Ruler,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { getAnatomicalSize } from "../data/anatomicalSizes";
import { CONCEPT_MAP } from "../data/concepts";
import { findHdOrganForSelection } from "../data/hdOrgans";
import { getMuscleAttachment } from "../data/muscleAttachments";
import { getMuscleInnervation, isLikelyMuscleStructure, resolveNerveTarget } from "../data/muscleInnervation";
import { MICRO_INSETS, SYSTEM_MAP } from "../data/systems";
import { getTextbookBrief } from "../data/textbookFacts";
import { hdDeepDiveActions, useHdDeepDiveState } from "../scene/hdDeepDiveState";
import { useAnatomyStore } from "../store/useAnatomyStore";
import { addConceptToDeck } from "../utils/fsrs";
import { MuscleAttachmentsSection } from "./MuscleAttachmentsSection";

interface Props {
  onAddedToFsrs: () => void;
}

export function DeepDiveStudio({ onAddedToFsrs }: Props) {
  const [fsrsSaved, setFsrsSaved] = useState(false);
  const [partsExpanded, setPartsExpanded] = useState(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const selectedInfo = useAnatomyStore((s) => s.selectedInfo);
  const sex = useAnatomyStore((s) => s.sex);
  const manifest = useAnatomyStore((s) => s.manifest);
  const deepDiveSpinning = useAnatomyStore((s) => s.deepDiveSpinning);
  const exitDeepDive = useAnatomyStore((s) => s.exitDeepDive);
  const toggleDeepDiveSpin = useAnatomyStore((s) => s.toggleDeepDiveSpin);
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);
  const setActiveInset = useAnatomyStore((s) => s.setActiveInset);
  const hdState = useHdDeepDiveState();

  // Programmatic focus routing per Modern Web Guidance + Escape key handler
  useEffect(() => {
    headingRef.current?.focus();
    setPartsExpanded(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        exitDeepDive();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exitDeepDive, selectedInfo?.organId]);

  if (!selectedInfo) return null;

  const matchedHd =
    hdState.activeEntry ??
    findHdOrganForSelection(
      {
        organId: selectedInfo.organId,
        system: selectedInfo.system,
        curatedSlug: selectedInfo.curatedSlug,
        displayName: selectedInfo.displayName,
      },
      sex
    ) ??
    null;
  const isHdActive = Boolean(matchedHd && hdState.renderMode === "hd" && !hdState.loadError);
  const hasOuterShell = hdState.parts.some((p) => p.isOuterShell);
  const hiddenPartSet = new Set(hdState.hiddenPartIds);
  const visiblePartsCount = Math.max(0, hdState.parts.length - hdState.hiddenPartIds.length);
  const focusedPart = hdState.focusedPartId
    ? hdState.parts.find((p) => p.organId === hdState.focusedPartId) ?? null
    : null;

  const sys = SYSTEM_MAP[selectedInfo.system];
  const brief = getTextbookBrief(selectedInfo);
  const size = getAnatomicalSize(selectedInfo, sex);
  const muscleAttachment = getMuscleAttachment(selectedInfo);
  const muscleInnervation = getMuscleInnervation(selectedInfo);
  const nerveTarget = muscleInnervation
    ? resolveNerveTarget(muscleInnervation.nerveOrganId, manifest, selectedInfo.laterality)
    : null;

  const jumpToRelated = (targetSlug: string) => {
    if (!manifest) return;
    const base = targetSlug.replace(/-/g, "_");
    const clean = targetSlug.replace(/-/g, " ");
    const sideSuffix = selectedInfo.laterality === "left" ? "_l" : selectedInfo.laterality === "right" ? "_r" : "";
    const exactSameSide = sideSuffix ? manifest.organs.find((o) => o.organ_id === `${base}${sideSuffix}`) : undefined;
    const hit =
      exactSameSide ??
      manifest.organs.find(
        (o) =>
          o.organ_id === base ||
          o.name_en.toLowerCase().startsWith(clean) ||
          o.name_en.toLowerCase().includes(clean)
      );
    if (hit) {
      requestFocusOrgan(hit.organ_id, hit.system);
      useAnatomyStore.setState({ isolatedKeys: [hit.organ_id], ghostOthers: false });
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 top-[48px] z-30 flex flex-col justify-end md:flex-row md:items-stretch md:justify-start">
      {/* Left Structured Textbook Sheet (Mobile: Bottom Half Sheet) */}
      <aside
        aria-label={`Deep Dive study sheet for ${selectedInfo.displayName}`}
        className="atlas-sheet-left-enter pointer-events-auto flex max-h-[52dvh] w-full flex-col border-t md:h-full md:max-h-none md:w-[46%] md:max-w-[560px] md:border-r md:border-t-0"
        style={{
          background: "var(--surface-panel)",
          borderColor: "var(--border-strong)",
          boxShadow: "12px 0 36px -12px rgba(10, 18, 28, 0.25)",
        }}
      >
        {/* Top Action Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4 sm:py-3"
          style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
        >
          <button
            type="button"
            onClick={exitDeepDive}
            className="touch-target-y inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold hover:opacity-85"
            style={{
              background: "var(--surface-elevated)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Full Body</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleDeepDiveSpin}
              className="touch-target-y inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:opacity-85"
              style={{
                borderColor: "var(--border-hairline)",
                background: "var(--surface-panel)",
                color: "var(--text-secondary)",
              }}
            >
              {deepDiveSpinning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{deepDiveSpinning ? "Pause Rotation" : "Auto-Rotate"}</span>
              <span className="sm:hidden">{deepDiveSpinning ? "Pause" : "Spin"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                addConceptToDeck(selectedInfo.curatedSlug ?? selectedInfo.organId);
                setFsrsSaved(true);
                onAddedToFsrs();
                setTimeout(() => setFsrsSaved(false), 1800);
              }}
              className="touch-target-y inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium"
              style={{
                borderColor: fsrsSaved ? "var(--accent)" : "var(--border-hairline)",
                background: fsrsSaved ? "var(--accent-tint)" : "var(--surface-panel)",
                color: fsrsSaved ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {fsrsSaved ? "Saved" : "Review"}
            </button>
          </div>
        </div>

        {/* Scrollable Concise Textbook Details */}
        <div className="thin-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <header>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold"
                style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)", background: "var(--surface-subtle)" }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: sys?.accentHex ?? "#f59e0b" }} />
                {sys?.name ?? selectedInfo.system}
              </span>
              {selectedInfo.fmaId && (
                <span className="rounded border px-1.5 py-0.5 font-mono text-[10px]" style={{ borderColor: "var(--accent)", color: "var(--accent)" }}>
                  {selectedInfo.fmaId}
                </span>
              )}
              {selectedInfo.uberonId && (
                <span className="rounded border px-1.5 py-0.5 font-mono text-[10px]" style={{ borderColor: "var(--accent)", color: "var(--accent)" }}>
                  {selectedInfo.uberonId}
                </span>
              )}
              {matchedHd && (
                <span
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold"
                  style={{
                    borderColor: isHdActive ? "var(--accent)" : "var(--border-hairline)",
                    background: isHdActive ? "var(--accent-tint)" : "var(--surface-subtle)",
                    color: isHdActive ? "var(--accent)" : "var(--text-muted)",
                  }}
                >
                  <Sparkles className="h-3 w-3" />
                  {hdState.loadingPct !== null
                    ? `Loading HD ${hdState.loadingPct}%`
                    : isHdActive
                      ? `HD Multi-Part · ${matchedHd.structureCount} parts`
                      : "HD Available"}
                </span>
              )}
            </div>

            {matchedHd && (
              <div
                className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px]"
                style={{
                  borderColor: isHdActive ? "var(--accent)" : "var(--border-hairline)",
                  background: isHdActive ? "var(--accent-tint)" : "var(--surface-subtle)",
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    {matchedHd.title}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                    {Math.round(matchedHd.triangleCount / 1000).toLocaleString()}k tris · {matchedHd.structureCount} sub-structures · {matchedHd.highlights}
                  </div>
                </div>
                <div
                  className="inline-flex shrink-0 overflow-hidden rounded-md border"
                  style={{ borderColor: "var(--border-strong)", background: "var(--surface-panel)" }}
                  role="group"
                  aria-label="3D specimen detail mode"
                >
                  <button
                    type="button"
                    onClick={() => hdDeepDiveActions.setRenderMode("hd")}
                    aria-pressed={hdState.renderMode === "hd"}
                    className="px-2 py-1 text-[10px] font-semibold transition-colors"
                    style={{
                      background: hdState.renderMode === "hd" ? "var(--accent)" : "transparent",
                      color: hdState.renderMode === "hd" ? "#ffffff" : "var(--text-secondary)",
                    }}
                  >
                    HD Model
                  </button>
                  <button
                    type="button"
                    onClick={() => hdDeepDiveActions.setRenderMode("atlas")}
                    aria-pressed={hdState.renderMode === "atlas"}
                    className="px-2 py-1 text-[10px] font-semibold transition-colors"
                    style={{
                      background: hdState.renderMode === "atlas" ? "var(--accent)" : "transparent",
                      color: hdState.renderMode === "atlas" ? "#ffffff" : "var(--text-secondary)",
                    }}
                  >
                    Atlas
                  </button>
                </div>
              </div>
            )}

            {isHdActive && hdState.parts.length > 1 && (
              <div
                className="mt-2 rounded-lg border text-xs"
                style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
              >
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setPartsExpanded((v) => !v)}
                    aria-expanded={partsExpanded}
                    className="inline-flex items-center gap-1.5 font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <Layers className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                    <span>
                      Internal Sub-Structures ({visiblePartsCount}/{hdState.parts.length})
                    </span>
                    {partsExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  <div className="flex items-center gap-1.5">
                    {hasOuterShell && (
                      <button
                        type="button"
                        onClick={() => hdDeepDiveActions.toggleTranslucentShells()}
                        className="rounded border px-2 py-0.5 text-[10px] font-medium hover:opacity-85"
                        style={{
                          borderColor: "var(--border-strong)",
                          background: "var(--surface-panel)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {hdState.translucentShells ? "Solid Shell" : "Reveal Interior"}
                      </button>
                    )}
                    {hdState.hiddenPartIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => hdDeepDiveActions.showAllParts()}
                        className="rounded border px-2 py-0.5 text-[10px] font-medium hover:opacity-85"
                        style={{
                          borderColor: "var(--accent)",
                          background: "var(--surface-panel)",
                          color: "var(--accent)",
                        }}
                      >
                        Show All
                      </button>
                    )}
                  </div>
                </div>
                {partsExpanded && (
                  <div
                    className="thin-scroll max-h-44 space-y-0.5 overflow-y-auto border-t px-2 py-1.5"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    {hdState.parts.map((part) => {
                      const isHidden = hiddenPartSet.has(part.organId);
                      const isFocused = hdState.focusedPartId === part.organId;
                      return (
                        <div
                          key={part.organId}
                          className="flex items-center justify-between gap-2 rounded px-2 py-1 text-[11px]"
                          style={{
                            background: isFocused ? "var(--accent-tint)" : "transparent",
                            opacity: isHidden ? 0.55 : 1,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              hdDeepDiveActions.setFocusedPart(isFocused ? null : part.organId)
                            }
                            className="min-w-0 flex-1 truncate text-left font-medium hover:underline"
                            style={{ color: isFocused ? "var(--accent)" : "var(--text-primary)" }}
                          >
                            {part.displayName}
                            {part.isOuterShell ? " (Outer Shell)" : ""}
                          </button>
                          <button
                            type="button"
                            onClick={() => hdDeepDiveActions.togglePartVisibility(part.organId)}
                            aria-label={`${isHidden ? "Show" : "Hide"} ${part.displayName}`}
                            className="shrink-0 rounded p-0.5 hover:opacity-80"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mt-2 text-2xl font-semibold tracking-tight outline-none"
              style={{ color: "var(--text-primary)" }}
            >
              {selectedInfo.displayName}
            </h2>
            {selectedInfo.latinName &&
              selectedInfo.latinName.toLowerCase() !== selectedInfo.displayName.toLowerCase() && (
                <p className="font-latin mt-0.5 text-sm" style={{ color: "var(--text-muted)" }}>
                  {selectedInfo.latinName}
                </p>
              )}
            <p className="mt-2.5 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {brief.summary}
            </p>
          </header>

          {selectedInfo.variantNote && (
            <div
              className="flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed"
              style={{ borderColor: "#d99a26", background: "rgba(217,154,38,0.12)", color: "var(--text-primary)" }}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>{selectedInfo.variantNote}</span>
            </div>
          )}

          {/* Key Takeaways */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Key Textbook Facts
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: "var(--text-primary)" }}>
              {brief.keyBullets.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-md border px-3 py-2"
                  style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "#f59e0b" }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Landmarks Chips */}
          {brief.landmarks.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Key Landmarks &amp; Hierarchy
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {brief.landmarks.map((lm) => (
                  <span
                    key={lm}
                    className="rounded-md border px-2.5 py-1 text-xs font-medium"
                    style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-secondary)" }}
                  >
                    {lm}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Structured Clinical Reference Rows */}
          <section className="divide-y rounded-lg border text-xs" style={{ borderColor: "var(--border-hairline)" }}>
            {size && (
              <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2.5" style={{ background: "var(--surface-subtle)" }}>
                <span className="inline-flex items-center gap-1 font-semibold" style={{ color: "var(--text-muted)" }}>
                  <Ruler className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
                  {sex === "female" ? "Female Avg" : "Male Avg"}
                </span>
                <span className="font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {size.formatted}
                  {size.note && (
                    <span className="ml-1.5 font-normal" style={{ color: "var(--text-secondary)" }}>
                      · {size.label} ({size.note})
                    </span>
                  )}
                </span>
              </div>
            )}
            <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2.5">
              <span className="font-semibold" style={{ color: "var(--text-muted)" }}>Blood Supply</span>
              <span style={{ color: "var(--text-primary)" }}>{brief.bloodSupply}</span>
            </div>
            <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2.5">
              <span className="font-semibold" style={{ color: "var(--text-muted)" }}>Innervation</span>
              <span style={{ color: "var(--text-primary)" }}>
                {muscleInnervation ? (
                  <span className="block space-y-1">
                    <span className="block font-semibold">
                      {nerveTarget ? (
                        <button
                          type="button"
                          onClick={() => {
                            requestFocusOrgan(nerveTarget.organ_id, nerveTarget.system);
                            useAnatomyStore.setState({ isolatedKeys: [nerveTarget.organ_id], ghostOthers: false });
                          }}
                          title={`View ${nerveTarget.name_en} in 3D`}
                          className="inline underline decoration-[1.5px] underline-offset-2 hover:opacity-80"
                          style={{ color: "var(--accent)", textDecorationColor: "var(--accent)" }}
                        >
                          {muscleInnervation.nerve}
                        </button>
                      ) : (
                        muscleInnervation.nerve
                      )}
                    </span>
                    <span className="block text-[11px]" style={{ color: "var(--text-secondary)" }}>
                      <strong>Roots:</strong> {muscleInnervation.roots}
                    </span>
                    {muscleInnervation.details && (
                      <span className="block text-[11px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                        {muscleInnervation.details}
                      </span>
                    )}
                  </span>
                ) : isLikelyMuscleStructure(selectedInfo) ? (
                  <span style={{ color: "var(--text-muted)" }}>
                    Verified innervation details are currently unavailable for this structure.
                  </span>
                ) : (
                  brief.innervation
                )}
              </span>
            </div>
            {!muscleAttachment && (
              <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2.5">
                <span className="font-semibold" style={{ color: "var(--text-muted)" }}>Relations</span>
                <span style={{ color: "var(--text-primary)" }}>{brief.attachmentsOrRelations}</span>
              </div>
            )}
          </section>

          {muscleAttachment && (
            <MuscleAttachmentsSection
              attachment={muscleAttachment}
              laterality={selectedInfo.laterality}
              manifest={manifest}
              compact
              onFocusBone={(organId, system) => {
                requestFocusOrgan(organId, system);
                useAnatomyStore.setState({ isolatedKeys: [organId], ghostOthers: false });
              }}
            />
          )}

          {/* Clinical Pearl */}
          <section
            className="rounded-lg border p-3.5"
            style={{ borderColor: "var(--accent)", background: "var(--accent-tint)" }}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--accent)" }}>
              <Stethoscope className="h-3.5 w-3.5" />
              Clinical Pearl
            </div>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--text-primary)" }}>
              {brief.clinicalPearl}
            </p>
          </section>

          {/* Micro-Anatomy Companion */}
          {selectedInfo.microInset && (
            <button
              type="button"
              onClick={() => setActiveInset(selectedInfo.microInset!)}
              className="flex w-full items-center gap-2.5 rounded-lg border p-3 text-left hover:opacity-90"
              style={{ borderColor: "var(--border-strong)", background: "var(--surface-subtle)" }}
            >
              <Microscope className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
              <div className="min-w-0">
                <div className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                  Open Micro-Anatomy: {MICRO_INSETS[selectedInfo.microInset].title}
                </div>
                <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {MICRO_INSETS[selectedInfo.microInset].scaleLabel} · {MICRO_INSETS[selectedInfo.microInset].subtitle}
                </div>
              </div>
            </button>
          )}

          {/* Related Structures Jump Links */}
          {selectedInfo.relations.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Inspect Related Structures
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedInfo.relations.map((rel) => {
                  const target = CONCEPT_MAP[rel.targetSlug];
                  if (!target) return null;
                  return (
                    <button
                      key={`${rel.type}-${rel.targetSlug}`}
                      type="button"
                      onClick={() => jumpToRelated(rel.targetSlug)}
                      className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium hover:opacity-85"
                      style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-primary)" }}
                    >
                      <Link2 className="h-3 w-3" style={{ color: "var(--accent)" }} />
                      {target.canonicalName}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer Provenance */}
        <div
          className="flex flex-col gap-0.5 border-t px-4 py-2 text-[11px] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          style={{
            borderColor: "var(--border-hairline)",
            color: "var(--text-muted)",
            paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
          }}
        >
          <span className="min-w-0 truncate">{brief.referenceSource}</span>
          <span className="min-w-0 shrink-0 truncate font-mono sm:max-w-[46%] sm:text-right">
            {isHdActive && matchedHd
              ? `${matchedHd.credit.split("/")[0].trim()} · ${matchedHd.license}`
              : `${selectedInfo.sourceCredit.split("(")[0].trim()} · ${selectedInfo.license}`}
          </span>
        </div>
      </aside>

      {/* Right-Side Subtle Floating Caption Badge */}
      <div className="pointer-events-none hidden flex-1 items-end justify-center pb-5 md:flex">
        <div
          className="rounded-full border px-3.5 py-1.5 text-xs font-medium"
          style={{
            background: "var(--surface-panel)",
            borderColor: isHdActive && (hdState.hoveredPartName || focusedPart) ? "var(--accent)" : "var(--border-hairline)",
            color: "var(--text-secondary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          {isHdActive && matchedHd
            ? hdState.hoveredPartName
              ? `${hdState.hoveredPartName} · Click to highlight · Drag to rotate`
              : focusedPart
                ? `Focused: ${focusedPart.displayName} · Click again to clear · Esc to return`
                : `HD Multi-Part Model (${matchedHd.structureCount} parts) · Hover or click sub-parts · Esc to return`
            : "Isolated 3D Specimen · Drag to rotate freely · Scroll to zoom · Esc to return"}
        </div>
      </div>
    </div>
  );
}
