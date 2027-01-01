import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Crosshair,
  EyeOff,
  Flag,
  Focus,
  Ghost,
  Link2,
  Microscope,
  Ruler,
  Sparkles,
  X,
} from "lucide-react";
import { getAnatomicalSize } from "../data/anatomicalSizes";
import { CONCEPT_MAP } from "../data/concepts";
import { getMuscleAttachment } from "../data/muscleAttachments";
import { getMuscleInnervation, isLikelyMuscleStructure } from "../data/muscleInnervation";
import { findStudyTopicForOrgan } from "../data/syllabus";
import { MICRO_INSETS, SYSTEM_MAP } from "../data/systems";
import { useAnatomyStore } from "../store/useAnatomyStore";
import { addConceptToDeck } from "../utils/fsrs";
import { reportAnatomicalErrorApi } from "../api/client";
import { MuscleAttachmentsSection } from "./MuscleAttachmentsSection";
import { MuscleInnervationCard } from "./MuscleInnervationCard";

interface Props {
  onAddedToFsrs: () => void;
}

export function InspectorPanel({ onAddedToFsrs }: Props) {
  const [tab, setTab] = useState<"overview" | "clinical" | "relations">("overview");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState("");
  const [reportSent, setReportSent] = useState<string | null>(null);
  const [fsrsSaved, setFsrsSaved] = useState(false);

  const selectedOrganId = useAnatomyStore((s) => s.selectedOrganId);
  const selectedInfo = useAnatomyStore((s) => s.selectedInfo);
  const sex = useAnatomyStore((s) => s.sex);
  const manifest = useAnatomyStore((s) => s.manifest);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);
  const hideKey = useAnatomyStore((s) => s.hideKey);
  const isolateKey = useAnatomyStore((s) => s.isolateKey);
  const setActiveInset = useAnatomyStore((s) => s.setActiveInset);
  const enterDeepDive = useAnatomyStore((s) => s.enterDeepDive);
  const openStudyTopic = useAnatomyStore((s) => s.openStudyTopic);

  if (!selectedOrganId || !selectedInfo) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          Select any 3D structure
        </p>
        <p className="mt-1.5 max-w-[28ch] text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
          Click directly on any bone, muscle, vessel, nerve, or organ — double-click to zoom in, or press Ctrl+K to search all{" "}
          {(manifest?.organs.length ?? 3478).toLocaleString()} structures.
        </p>
      </div>
    );
  }

  const sys = SYSTEM_MAP[selectedInfo.system];
  const size = getAnatomicalSize(selectedInfo, sex);
  const muscleAttachment = getMuscleAttachment(selectedInfo);
  const muscleInnervation = getMuscleInnervation(selectedInfo);
  const showInnervationCard = Boolean(muscleInnervation) || isLikelyMuscleStructure(selectedInfo);
  const matchingStudyTopic = findStudyTopicForOrgan(selectedOrganId);

  const handleReport = async () => {
    if (!reportText.trim()) return;
    const mode = await reportAnatomicalErrorApi(selectedInfo.organId, reportText.trim());
    setReportText("");
    setReportOpen(false);
    setReportSent(mode === "api" ? "Sent to Django review queue." : "Saved locally (backend offline).");
    setTimeout(() => setReportSent(null), 4000);
  };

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
    if (hit) requestFocusOrgan(hit.organ_id, hit.system);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b px-4 py-3" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-[16px] font-semibold leading-snug [overflow-wrap:anywhere]" style={{ color: "var(--text-primary)" }}>
              {selectedInfo.displayName}
            </h2>
            {selectedInfo.latinName && (
              <p className="font-latin break-words text-xs [overflow-wrap:anywhere]" style={{ color: "var(--text-muted)" }}>
                {selectedInfo.latinName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => selectOrgan(null, null, false)}
            aria-label="Clear selection"
            className="touch-target-sm flex h-7 w-7 shrink-0 items-center justify-center rounded border"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Taxonomy & Verified Ontology Pills */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-medium"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: sys?.accentHex ?? "#888" }} />
            {sys?.shortName ?? selectedInfo.system}
          </span>
          <span className="rounded border px-2 py-0.5" style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}>
            {selectedInfo.classification}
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
        </div>

        {/* Anatomical donor variant banner (e.g. Visible Human Female L6) */}
        {selectedInfo.variantNote && (
          <div
            className="mt-2.5 flex items-start gap-2 rounded border p-2 text-xs leading-relaxed"
            style={{ borderColor: "#d99a26", background: "rgba(217,154,38,0.1)", color: "var(--text-primary)" }}
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>{selectedInfo.variantNote}</span>
          </div>
        )}

        {/* Structure manipulation actions */}
        <div className="mt-3 grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => hideKey(selectedOrganId)}
            className="flex flex-col items-center justify-center gap-0.5 rounded border py-1.5 text-[10px] font-medium"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-primary)", background: "var(--surface-subtle)" }}
            title="Hide structure (H)"
          >
            <EyeOff className="h-3.5 w-3.5" /> Hide
          </button>
          <button
            type="button"
            onClick={() => isolateKey(selectedOrganId, false)}
            className="flex flex-col items-center justify-center gap-0.5 rounded border py-1.5 text-[10px] font-medium"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-primary)", background: "var(--surface-subtle)" }}
            title="Isolate structure (I)"
          >
            <Focus className="h-3.5 w-3.5" /> Isolate
          </button>
          <button
            type="button"
            onClick={() => isolateKey(selectedOrganId, true)}
            className="flex flex-col items-center justify-center gap-0.5 rounded border py-1.5 text-[10px] font-medium"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-primary)", background: "var(--surface-subtle)" }}
            title="Ghost surrounding structures (X)"
          >
            <Ghost className="h-3.5 w-3.5" /> Ghost
          </button>
          <button
            type="button"
            onClick={() => requestFocusOrgan(selectedOrganId, selectedInfo.system)}
            className="flex flex-col items-center justify-center gap-0.5 rounded border py-1.5 text-[10px] font-medium"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-primary)", background: "var(--surface-subtle)" }}
            title="Frame camera on structure"
          >
            <Crosshair className="h-3.5 w-3.5" /> Frame
          </button>
          <button
            type="button"
            onClick={() => {
              addConceptToDeck(selectedInfo.curatedSlug ?? selectedInfo.organId);
              setFsrsSaved(true);
              onAddedToFsrs();
              setTimeout(() => setFsrsSaved(false), 1800);
            }}
            className="flex flex-col items-center justify-center gap-0.5 rounded border py-1.5 text-[10px] font-medium"
            style={{
              borderColor: fsrsSaved ? "var(--accent)" : "var(--border-hairline)",
              color: fsrsSaved ? "var(--accent)" : "var(--text-primary)",
              background: fsrsSaved ? "var(--accent-tint)" : "var(--surface-subtle)",
            }}
          >
            <BookmarkPlus className="h-3.5 w-3.5" /> {fsrsSaved ? "Added" : "Review"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => enterDeepDive(selectedOrganId)}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
          style={{ background: "var(--accent)" }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Deep Dive Study View
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        {matchingStudyTopic && (
          <button
            type="button"
            onClick={() => openStudyTopic(matchingStudyTopic.id)}
            className="mt-1.5 flex w-full items-center justify-between gap-1.5 rounded-md border px-2.5 py-1.5 text-left text-[11.5px] font-semibold transition-colors hover:border-[var(--accent)]"
            style={{
              borderColor: "var(--border-strong)",
              background: "var(--accent-tint)",
              color: "var(--accent)",
            }}
          >
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">MBBS Lesson: {matchingStudyTopic.title}</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b text-xs font-medium" style={{ borderColor: "var(--border-hairline)" }}>
        {(["overview", "clinical", "relations"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className="border-b-2 py-2 capitalize"
            style={{
              borderColor: tab === t ? "var(--accent)" : "transparent",
              color: tab === t ? "var(--text-primary)" : "var(--text-muted)",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-sm leading-relaxed">
        {tab === "overview" && (
          <>
            {size && (
              <section
                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5"
                style={{ borderColor: "var(--border-strong)", background: "var(--surface-subtle)" }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                    <Ruler className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
                    {size.label} ({sex === "female" ? "Female" : "Male"})
                  </div>
                  {size.note && (
                    <div className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                      {size.note}
                    </div>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {size.formatted}
                </span>
              </section>
            )}
            {selectedInfo.path.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Anatomical Hierarchy
                </h3>
                <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                  {selectedInfo.path.join(" › ")}
                </p>
              </section>
            )}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                Location
              </h3>
              <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                {selectedInfo.location}
              </p>
            </section>
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                Description
              </h3>
              <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                {selectedInfo.description}
              </p>
            </section>
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                Primary Function
              </h3>
              <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                {selectedInfo.functionText}
              </p>
            </section>

            {showInnervationCard && (
              <MuscleInnervationCard
                innervation={muscleInnervation}
                laterality={selectedInfo.laterality}
                manifest={manifest}
              />
            )}

            {selectedInfo.microInset && (
              <button
                type="button"
                onClick={() => setActiveInset(selectedInfo.microInset!)}
                className="flex w-full items-center gap-2.5 rounded-md border p-3 text-left transition-colors hover:opacity-90"
                style={{ borderColor: "var(--accent)", background: "var(--accent-tint)", color: "var(--text-primary)" }}
              >
                <Microscope className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">Explore Microscopic View</div>
                  <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>
                    {MICRO_INSETS[selectedInfo.microInset].title} ({MICRO_INSETS[selectedInfo.microInset].scaleLabel})
                  </div>
                </div>
              </button>
            )}
          </>
        )}

        {tab === "clinical" && (
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
              Clinical Correlation
            </h3>
            <p className="mt-1.5" style={{ color: "var(--text-primary)" }}>
              {selectedInfo.clinicalNotes}
            </p>
            <p className="mt-4 rounded border p-2.5 text-xs" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
              Educational reference only. Not intended for clinical diagnosis or patient management.
            </p>
          </section>
        )}

        {tab === "relations" && (
          <div className="space-y-4">
            {muscleAttachment && (
              <MuscleAttachmentsSection
                attachment={muscleAttachment}
                laterality={selectedInfo.laterality}
                manifest={manifest}
              />
            )}

            {selectedInfo.relations.length > 0 ? (
              <div className="space-y-1.5">
                {muscleAttachment && (
                  <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                    Connected Structures
                  </h3>
                )}
                {selectedInfo.relations.map((rel, i) => {
                  const target = CONCEPT_MAP[rel.targetSlug];
                  if (!target) return null;
                  return (
                    <button
                      key={`${rel.targetSlug}-${rel.type}-${i}`}
                      type="button"
                      onClick={() => jumpToRelated(target.slug)}
                      className="touch-target-y flex w-full items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs hover:opacity-90"
                      style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
                    >
                      <div className="flex items-center gap-2">
                        <Link2 className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
                        <div>
                          <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                            {target.canonicalName}
                          </div>
                          <div className="text-[11px] capitalize" style={{ color: "var(--text-muted)" }}>
                            {rel.type.replace(/_/g, " ")}
                            {rel.label ? ` · ${rel.label}` : ""}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : !muscleAttachment ? (
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {selectedInfo.system === "muscular"
                  ? "Exact origin and insertion landmarks are not yet curated for this connective tissue or sub-structure. "
                  : ""}
                Use <strong>Ghost (X)</strong> or <strong>Cross-Section</strong> to inspect spatial neighbors directly in 3D.
              </p>
            ) : null}
          </div>
        )}
      </div>

      {/* Footer provenance & error report */}
      <div className="border-t px-4 py-2.5 text-[11px]" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate" title={selectedInfo.sourceCredit}>
            {selectedInfo.sourceCredit} · {selectedInfo.license}
          </span>
          <button
            type="button"
            onClick={() => setReportOpen((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 underline-offset-2 hover:underline"
            style={{ color: "var(--text-secondary)" }}
          >
            <Flag className="h-3 w-3" /> Report
          </button>
        </div>
        {reportSent && <div className="mt-1 text-emerald-600">{reportSent}</div>}
        {reportOpen && (
          <div className="mt-2 space-y-1.5">
            <textarea
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              rows={2}
              placeholder="Describe suspected anatomical or labeling issue..."
              className="w-full rounded border bg-transparent p-1.5 text-xs outline-none"
              style={{ borderColor: "var(--border-strong)", color: "var(--text-primary)" }}
            />
            <div className="flex justify-end gap-1.5">
              <button type="button" onClick={() => setReportOpen(false)} className="rounded border px-2 py-0.5" style={{ borderColor: "var(--border-hairline)" }}>
                Cancel
              </button>
              <button type="button" onClick={handleReport} className="rounded px-2 py-0.5 font-medium text-white" style={{ background: "var(--accent)" }}>
                Submit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
