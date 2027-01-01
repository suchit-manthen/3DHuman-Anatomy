import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Eye,
  HeartPulse,
  Layers,
  Tag,
  X,
  XCircle,
} from "lucide-react";
import { getStudyTopicById, STUDY_TOPICS } from "../data/syllabus";
import {
  loadSyllabusProgress,
  markTopicStudied,
  recordTopicPractice,
  type TopicProgressRecord,
} from "../data/syllabus/progress";
import type { StudyClarityMode, StudyTopic } from "../data/syllabus/types";
import { getStudyRoleHex } from "../scene/materials";
import { useAnatomyStore } from "../store/useAnatomyStore";
import { addConceptToDeck, getDueConcepts, loadFsrsDeck } from "../utils/fsrs";
import { triggerHaptic } from "../utils/haptics";
import { HeartCoronaryDiagram } from "./HeartCoronaryDiagram";

interface Props {
  onAddedToFsrs: () => void;
}

export function StudyPanel({ onAddedToFsrs }: Props) {
  const studyTopicId = useAnatomyStore((s) => s.studyTopicId);
  const studyStepId = useAnatomyStore((s) => s.studyStepId);
  const studyClarity = useAnatomyStore((s) => s.studyClarity);
  const studyCutaway = useAnatomyStore((s) => s.studyCutaway);
  const studyCutawayOrganIds = useAnatomyStore((s) => s.studyCutawayOrganIds);
  const studyShowPins = useAnatomyStore((s) => s.studyShowPins);
  const theme = useAnatomyStore((s) => s.theme);

  const openStudyTopic = useAnatomyStore((s) => s.openStudyTopic);
  const setStudyStep = useAnatomyStore((s) => s.setStudyStep);
  const setStudyClarity = useAnatomyStore((s) => s.setStudyClarity);
  const setStudyCutaway = useAnatomyStore((s) => s.setStudyCutaway);
  const setStudyShowPins = useAnatomyStore((s) => s.setStudyShowPins);
  const setStudyCustomView = useAnatomyStore((s) => s.setStudyCustomView);
  const backToSyllabus = useAnatomyStore((s) => s.backToSyllabus);
  const closeStudy = useAnatomyStore((s) => s.closeStudy);
  const setMode = useAnatomyStore((s) => s.setMode);

  const isDark = theme === "dark";
  const topic = getStudyTopicById(studyTopicId);

  const [tab, setTab] = useState<"visuals" | "notes" | "practice">("visuals");
  const [progressMap, setProgressMap] = useState<Record<string, TopicProgressRecord>>(() => loadSyllabusProgress());
  const [spotterActive, setSpotterActive] = useState(false);
  const [spotterIdx, setSpotterIdx] = useState(0);
  const [spotterPick, setSpotterPick] = useState<string | null>(null);
  const [spotterCorrectCount, setSpotterCorrectCount] = useState(0);
  const [showCaseAnswer, setShowCaseAnswer] = useState(false);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, string>>({});
  const [fsrsAdded, setFsrsAdded] = useState(false);

  const dueFsrsCount = useMemo(() => getDueConcepts(loadFsrsDeck()).length, [fsrsAdded, studyTopicId]);

  const handleOpenTopic = (t: StudyTopic) => {
    const savedStep = progressMap[t.id]?.lastStepId;
    setTab("visuals");
    setSpotterActive(false);
    setSpotterPick(null);
    setShowCaseAnswer(false);
    setMcqAnswers({});
    setFsrsAdded(false);
    openStudyTopic(t.id, savedStep);
    setProgressMap(markTopicStudied(t.id, savedStep ?? t.defaultStepId));
  };

  // === STATE 1: Clean MBBS Syllabus Index ===
  if (!topic) {
    const masteredCount = STUDY_TOPICS.filter((t) => progressMap[t.id]?.status === "mastered").length;

    return (
      <div className="flex h-full min-w-0 flex-col">
        <div className="shrink-0 border-b px-4 py-3" style={{ borderColor: "var(--border-hairline)" }}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
                <h2 className="text-[15px] font-semibold leading-tight" style={{ color: "var(--text-primary)" }}>
                  MBBS Anatomy Study
                </h2>
              </div>
              <p className="mt-1 text-[11.5px] leading-snug" style={{ color: "var(--text-muted)" }}>
                High-yield 3D dissection lessons, visual cues, and active recall mapped to 1st-Year MBBS CBME.
              </p>
            </div>
            <button
              type="button"
              onClick={closeStudy}
              aria-label="Close study panel"
              className="touch-target-sm flex h-8 w-8 shrink-0 items-center justify-center rounded border"
              style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Compact Daily Study Strip */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-[11px]" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
            <span className="font-medium tabular-nums" style={{ color: "var(--text-secondary)" }}>
              Mastered: <strong style={{ color: "var(--text-primary)" }}>{masteredCount} / {STUDY_TOPICS.length}</strong>
            </span>
            {dueFsrsCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  closeStudy();
                  setMode("learn");
                }}
                className="font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                {dueFsrsCount} FSRS card{dueFsrsCount === 1 ? "" : "s"} due →
              </button>
            ) : (
              <span style={{ color: "var(--text-muted)" }}>Zero login · saved locally</span>
            )}
          </div>
        </div>

        <div className="thin-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          {STUDY_TOPICS.map((item) => {
            const prog = progressMap[item.id];
            const statusLabel =
              prog?.status === "mastered" ? "Mastered" : prog?.status === "studied" ? "In Progress" : "Start";
            const statusColor =
              prog?.status === "mastered"
                ? "#177b51"
                : prog?.status === "studied"
                  ? "var(--accent)"
                  : "var(--text-muted)";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenTopic(item)}
                className="group w-full rounded-lg border p-3.5 text-left transition-colors hover:border-[var(--accent)]"
                style={{
                  borderColor: "var(--border-strong)",
                  background: "var(--surface-subtle)",
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded px-1.5 py-0.5 font-semibold"
                      style={{ background: "var(--accent-tint)", color: "var(--accent)" }}
                    >
                      {item.regionLabel}
                    </span>
                    <span
                      className="rounded border px-1.5 py-0.5 font-medium"
                      style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
                    >
                      Paper {item.paper}
                    </span>
                    <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                      {item.cbmeCodes[0]}–{item.cbmeCodes[item.cbmeCodes.length - 1]}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold" style={{ color: statusColor }}>
                    {statusLabel}
                  </span>
                </div>

                <div className="mt-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[11.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {item.subtitle}
                    </p>
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: "var(--accent)" }} />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                  <span>{item.relatedOrganIds.length} 3D structures</span>
                  <span>·</span>
                  <span>{item.steps.length} guided views</span>
                  <span>·</span>
                  <span>{item.spotters.length} spotters &amp; {item.mcqs.length} MCQs</span>
                </div>
              </button>
            );
          })}

          <p className="px-1 text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Built one flagship topic at a time—every 3D structure is color-calibrated for both light and dark mode visibility before publishing.
          </p>
        </div>
      </div>
    );
  }

  // === STATE 2: Active Flagship MBBS Topic ===
  const activeStep = topic.steps.find((s) => s.id === studyStepId) ?? topic.steps[0];
  const anatomySteps = topic.steps.filter((s) => s.kind === "anatomy");
  const clinicalSteps = topic.steps.filter((s) => s.kind === "clinical");
  const currentSpotter = topic.spotters[spotterIdx];

  const selectStep = (stepId: string) => {
    setSpotterActive(false);
    setSpotterPick(null);
    setStudyStep(stepId);
    setProgressMap(markTopicStudied(topic.id, stepId));
  };

  const focusOrganFromNotes = (organId: string, fallbackStepId?: string) => {
    triggerHaptic("light");
    setTab("visuals");
    if (fallbackStepId) {
      selectStep(fallbackStepId);
      return;
    }
    const roles: Record<string, "primary" | "context"> = {};
    for (const ctxId of topic.contextOrganIds) roles[ctxId] = "context";
    roles[organId] = "primary";
    setStudyCustomView({
      roles,
      focusIds: [organId],
      pins: [{ organId, label: organId.replace(/_/g, " "), role: "primary" }],
      hideLabels: false,
    });
  };

  const startSpotterAt = (idx: number) => {
    const item = topic.spotters[idx];
    if (!item) return;
    triggerHaptic("light");
    setSpotterIdx(idx);
    setSpotterPick(null);
    if (idx === 0) setSpotterCorrectCount(0);
    setSpotterActive(true);

    const roles: Record<string, typeof item.role | "context"> = {};
    for (const ctxId of item.contextOrganIds) roles[ctxId] = "context";
    roles[item.organId] = item.role;

    setStudyCustomView({
      roles,
      focusIds: [item.organId, ...item.contextOrganIds.slice(0, 2)],
      pins: [],
      cameraDir: item.cameraDir,
      cameraPadding: 2.3,
      minDist: 0.34,
      hideLabels: true,
    });
  };

  const endSpotter = () => {
    setSpotterActive(false);
    setSpotterPick(null);
    setStudyStep(topic.defaultStepId);
  };

  const switchSubTab = (next: "visuals" | "notes" | "practice") => {
    setTab(next);
    if (next !== "practice" && spotterActive) {
      endSpotter();
    }
  };

  const handleAddTopicToFsrs = () => {
    topic.fsrsConcepts.forEach((slug) => addConceptToDeck(slug));
    triggerHaptic("success");
    setFsrsAdded(true);
    onAddedToFsrs();
  };

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* Header */}
      <div className="shrink-0 border-b px-3.5 py-2.5" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => {
                  setSpotterActive(false);
                  backToSyllabus();
                }}
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold hover:border-[var(--accent)]"
                style={{ borderColor: "var(--border-hairline)", color: "var(--accent)", background: "var(--accent-tint)" }}
              >
                <ArrowLeft className="h-3 w-3" /> Syllabus
              </button>
              <span
                className="rounded border px-1.5 py-0.5 font-medium"
                style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
              >
                Paper {topic.paper} · {topic.regionLabel}
              </span>
              <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                {topic.cbmeCodes[0]}–{topic.cbmeCodes[topic.cbmeCodes.length - 1]}
              </span>
            </div>
            <h2 className="mt-1.5 break-words text-[15px] font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
              {topic.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeStudy}
            aria-label="Close study lesson and return to atlas"
            className="touch-target-sm flex h-8 w-8 shrink-0 items-center justify-center rounded border"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3 Calm Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Study topic sections"
        className="grid shrink-0 grid-cols-3 border-b text-xs font-medium"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        {(
          [
            ["visuals", "3D & Visuals"],
            ["notes", "Study Notes"],
            ["practice", "Practice"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => switchSubTab(id)}
            className="touch-target-y min-h-9 border-b-2 py-2"
            style={{
              borderColor: tab === id ? "var(--accent)" : "transparent",
              color: tab === id ? "var(--text-primary)" : "var(--text-muted)",
              fontWeight: tab === id ? 600 : 500,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="thin-scroll flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3 text-xs leading-relaxed">
        {tab === "visuals" && (
          <>
            {/* 3D Visibility Clarity Bar (Focus / X-Ray / Natural + Pin Toggle) */}
            <div className="space-y-2 rounded-md border px-2.5 py-2" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-0.5" role="group" aria-label="3D view clarity mode">
                  {(
                    (activeStep?.standaloneModelUrl
                      ? [
                          ["focus", "Focus"],
                          ["natural", "Natural"],
                        ]
                      : [
                          ["focus", "Focus"],
                          ["xray", "X-Ray"],
                          ["natural", "Natural"],
                        ]) as [StudyClarityMode, string][]
                  ).map(([modeId, label]) => {
                    const active = studyClarity === modeId;
                    return (
                      <button
                        key={modeId}
                        type="button"
                        onClick={() => setStudyClarity(modeId)}
                        className="rounded px-2 py-1 text-[11px] font-medium transition-colors"
                        style={{
                          background: active ? "var(--surface-elevated)" : "transparent",
                          color: active ? "var(--accent)" : "var(--text-muted)",
                          fontWeight: active ? 600 : 500,
                          boxShadow: active ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  {activeStep?.standaloneModelUrl && (
                    <span
                      className="rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ borderColor: "var(--accent)", background: "var(--accent-tint)", color: "var(--accent)" }}
                    >
                      HD 164k
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      setStudyShowPins(!studyShowPins);
                    }}
                    aria-pressed={studyShowPins}
                    className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium"
                    style={{
                      borderColor: studyShowPins ? "var(--accent)" : "var(--border-hairline)",
                      background: studyShowPins ? "var(--accent-tint)" : "transparent",
                      color: studyShowPins ? "var(--accent)" : "var(--text-muted)",
                    }}
                  >
                    <Tag className="h-3 w-3" />
                    Pins {studyShowPins ? "On" : "Off"}
                  </button>
                </div>
              </div>

              {/* Selective Chamber Wall Cutaway Slicer (keeps internal valves, septum, chordae & conduction uncut!) */}
              {studyCutawayOrganIds.length > 0 && (
                <div className="flex items-center gap-2 border-t pt-1.5 text-[11px]" style={{ borderColor: "var(--border-hairline)" }}>
                  <span className="shrink-0 font-medium" style={{ color: "var(--text-secondary)" }}>
                    Wall Cutaway
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={studyCutaway}
                    onChange={(e) => setStudyCutaway(Number(e.target.value))}
                    aria-label="Slice open anterior chamber wall while keeping valves and internal structures intact"
                    className="clinical-slider flex-1"
                  />
                  <span className="w-8 shrink-0 text-right tabular-nums" style={{ color: "var(--text-muted)" }}>
                    {Math.round(studyCutaway * 100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Live Human-Vision Color Key (synced 1:1 with Light/Dark 3D materials) */}
            {activeStep && activeStep.legend.length > 0 && studyClarity !== "natural" && (
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 rounded-md border px-2.5 py-2 text-[11px]" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}>
                {activeStep.legend.map((entry) => (
                  <span key={`${entry.role}-${entry.label}`} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border"
                      style={{
                        background: getStudyRoleHex(entry.role, isDark),
                        borderColor: "var(--border-strong)",
                        opacity: entry.role === "context" ? 0.55 : 1,
                      }}
                    />
                    <span style={{ color: "var(--text-secondary)" }}>{entry.label}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Synced 2D Coronary & Conduction Map */}
            {topic.diagram === "heart-coronary" && (
              <HeartCoronaryDiagram
                activeStepId={studyStepId}
                isDark={isDark}
                onSelectStep={selectStep}
              />
            )}

            {/* Anatomy Layers */}
            <section className="space-y-1.5">
              <h3 className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                <Layers className="h-3 w-3" /> 3D Dissection Layers
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {anatomySteps.map((st) => {
                  const active = studyStepId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => selectStep(st.id)}
                      className="touch-target-y min-h-8 rounded border px-2.5 py-1 text-[11.5px] font-medium"
                      style={{
                        borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                        background: active ? "var(--accent-tint)" : "var(--surface-subtle)",
                        color: active ? "var(--accent)" : "var(--text-primary)",
                      }}
                    >
                      {st.shortLabel}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Clinical Occlusion Simulator */}
            {clinicalSteps.length > 0 && (
              <section className="space-y-1.5">
                <h3 className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  <HeartPulse className="h-3 w-3" /> Simulate Arterial Occlusion
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {clinicalSteps.map((st) => {
                    const active = studyStepId === st.id;
                    const lesionHex = getStudyRoleHex("lesion", isDark);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectStep(st.id)}
                        className="touch-target-y min-h-8 rounded border px-2.5 py-1 text-[11.5px] font-medium"
                        style={{
                          borderColor: active ? lesionHex : "var(--border-hairline)",
                          background: active ? "rgba(220,38,38,0.12)" : "var(--surface-subtle)",
                          color: active ? lesionHex : "var(--text-primary)",
                        }}
                      >
                        {st.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Active Step Insight Card */}
            {activeStep && (
              <div
                className="space-y-2 rounded-md border p-3"
                style={{
                  borderColor: activeStep.kind === "clinical" ? getStudyRoleHex("lesion", isDark) : "var(--accent)",
                  background: activeStep.kind === "clinical" ? "rgba(220,38,38,0.06)" : "var(--surface-subtle)",
                }}
              >
                <div className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
                  {activeStep.kind === "clinical" ? (
                    <Activity className="h-3.5 w-3.5 shrink-0" style={{ color: getStudyRoleHex("lesion", isDark) }} />
                  ) : (
                    <Eye className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
                  )}
                  <span>{activeStep.title}</span>
                </div>
                <p style={{ color: "var(--text-primary)" }}>{activeStep.summary}</p>
                <p style={{ color: "var(--text-secondary)" }}>
                  <strong style={{ color: "var(--text-primary)" }}>Visual Key:</strong> {activeStep.keyPoint}
                </p>
                {activeStep.clinicalTakeaway && (
                  <p style={{ color: "var(--text-secondary)" }}>
                    <strong style={{ color: "var(--text-primary)" }}>Clinical Pearl:</strong> {activeStep.clinicalTakeaway}
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {tab === "notes" && (
          <>
            {/* At-a-Glance Exam Strip */}
            <div className="grid grid-cols-2 gap-1.5">
              {topic.atAGlance.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-md border px-2.5 py-2"
                  style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                    {fact.label}
                  </div>
                  <div className="mt-0.5 text-[11.5px] font-medium" style={{ color: "var(--text-primary)" }}>
                    {fact.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Structured Collapsible MBBS Exam Sections */}
            <div className="space-y-2">
              {topic.notes.map((sec) => (
                <details
                  key={sec.id}
                  open={sec.defaultOpen}
                  className="rounded-md border"
                  style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
                >
                  <summary className="cursor-pointer select-none px-3 py-2.5 text-[12.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                    {sec.heading}
                  </summary>
                  <div className="space-y-2 border-t px-3 py-2.5" style={{ borderColor: "var(--border-hairline)" }}>
                    <ul className="list-disc space-y-1.5 pl-4" style={{ color: "var(--text-secondary)" }}>
                      {sec.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                    {sec.organRefs && sec.organRefs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {sec.organRefs.map((ref) => (
                          <button
                            key={ref.organId}
                            type="button"
                            onClick={() => focusOrganFromNotes(ref.organId, ref.stepId)}
                            className="rounded border px-2 py-0.5 text-[11px] font-semibold hover:opacity-85"
                            style={{
                              borderColor: "var(--accent)",
                              background: "var(--accent-tint)",
                              color: "var(--accent)",
                            }}
                          >
                            View {ref.label} in 3D →
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>

            {/* Viva Voce Q&A */}
            <section className="space-y-1.5">
              <h3 className="text-[10.5px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                High-Yield Viva Questions
              </h3>
              {topic.viva.map((v) => (
                <details
                  key={v.question}
                  className="rounded-md border px-3 py-2"
                  style={{ borderColor: "var(--border-hairline)", background: "var(--surface-panel)" }}
                >
                  <summary className="cursor-pointer text-[11.5px] font-medium" style={{ color: "var(--text-primary)" }}>
                    {v.question}
                  </summary>
                  <p className="mt-1.5 border-t pt-1.5 text-[11.5px]" style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}>
                    {v.answer}
                  </p>
                </details>
              ))}
            </section>

            {/* Honest Verification & References */}
            <div
              className="flex items-start gap-2 rounded-md border p-2.5 text-[11px] leading-snug"
              style={{ borderColor: "#d99a26", background: "rgba(217,154,38,0.09)", color: "var(--text-secondary)" }}
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong>Study Aid ({topic.reviewStatus === "draft" ? "Draft" : "Verified"}):</strong> Cross-check fine anatomical variations with your primary textbook before exams.
              </span>
            </div>

            <div className="border-t pt-2 text-[11px]" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
              <div className="font-semibold">References</div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {topic.references.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </>
        )}

        {tab === "practice" && (
          <>
            {/* 1-Click Daily FSRS Pipeline */}
            <div
              className="flex items-center justify-between gap-2 rounded-md border p-2.5"
              style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
            >
              <div className="min-w-0">
                <div className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>
                  Daily Spaced Repetition
                </div>
                <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Schedule {topic.fsrsConcepts.length} core concepts in your Learn FSRS queue
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddTopicToFsrs}
                className="touch-target-sm inline-flex shrink-0 items-center gap-1 rounded px-2.5 py-1.5 text-[11px] font-semibold text-white"
                style={{ background: fsrsAdded ? "#177b51" : "var(--accent)" }}
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                {fsrsAdded ? "Added" : "Add to FSRS"}
              </button>
            </div>

            {/* 3D OSPE Spotter Round */}
            <section
              className="space-y-2 rounded-md border p-3"
              style={{
                borderColor: spotterActive ? "var(--accent)" : "var(--border-hairline)",
                background: "var(--surface-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[12.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                    3D OSPE Spotter ({topic.spotters.length} Structures)
                  </h3>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Labels &amp; tooltips auto-hide so you test true 3D recognition.
                  </p>
                </div>
                {!spotterActive ? (
                  <button
                    type="button"
                    onClick={() => startSpotterAt(0)}
                    className="touch-target-sm shrink-0 rounded px-2.5 py-1.5 text-[11px] font-semibold text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    Start 3D Round
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={endSpotter}
                    className="shrink-0 text-[11px] font-semibold hover:underline"
                    style={{ color: "var(--accent)" }}
                  >
                    End Round
                  </button>
                )}
              </div>

              {spotterActive && currentSpotter && (
                <div className="space-y-2 border-t pt-2.5" style={{ borderColor: "var(--border-hairline)" }}>
                  <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
                    <span>
                      Pin {spotterIdx + 1} of {topic.spotters.length}
                    </span>
                    <span>Score: {spotterCorrectCount}</span>
                  </div>
                  <p className="text-[11px] italic" style={{ color: "var(--text-muted)" }}>
                    Clue: {currentSpotter.hint}
                  </p>
                  <div className="grid gap-1.5">
                    {currentSpotter.options.map((opt) => {
                      const picked = spotterPick === opt;
                      const ok = opt === currentSpotter.answer;
                      let border = "var(--border-hairline)";
                      let bg = "var(--surface-panel)";
                      if (spotterPick && ok) {
                        border = "#22a06b";
                        bg = "rgba(34,160,107,0.12)";
                      } else if (spotterPick && picked && !ok) {
                        border = "#dc2626";
                        bg = "rgba(220,38,38,0.12)";
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(spotterPick)}
                          onClick={() => {
                            triggerHaptic(ok ? "success" : "error");
                            setSpotterPick(opt);
                            const nextScore = ok ? spotterCorrectCount + 1 : spotterCorrectCount;
                            if (ok) setSpotterCorrectCount(nextScore);
                            if (spotterIdx + 1 >= topic.spotters.length) {
                              setProgressMap(
                                recordTopicPractice(topic.id, {
                                  spotterCorrect: nextScore,
                                  spotterTotal: topic.spotters.length,
                                })
                              );
                            }
                          }}
                          className="touch-target-y min-h-9 rounded border px-2.5 py-1.5 text-left text-[11.5px] font-medium"
                          style={{ borderColor: border, background: bg, color: "var(--text-primary)" }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {spotterPick && (
                    <div className="space-y-1.5 pt-1 text-[11px]">
                      <div className="font-semibold" style={{ color: spotterPick === currentSpotter.answer ? "#177b51" : "#b91c1c" }}>
                        {spotterPick === currentSpotter.answer ? "Correct!" : `Answer: ${currentSpotter.answer}`}
                      </div>
                      <p style={{ color: "var(--text-secondary)" }}>{currentSpotter.explanation}</p>
                      {spotterIdx + 1 < topic.spotters.length ? (
                        <button
                          type="button"
                          onClick={() => startSpotterAt(spotterIdx + 1)}
                          className="touch-target-sm rounded px-2.5 py-1 text-[11px] font-semibold text-white"
                          style={{ background: "var(--accent)" }}
                        >
                          Next Structure →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={endSpotter}
                          className="touch-target-sm rounded border px-2.5 py-1 text-[11px] font-semibold"
                          style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                        >
                          Finish Spotter Round
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Clinical Vignette */}
            <section
              className="space-y-2 rounded-md border p-3"
              style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[12.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                  Clinical Case: {topic.clinicalCase.title}
                </div>
                {topic.clinicalCase.relatedStepId && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("visuals");
                      selectStep(topic.clinicalCase.relatedStepId!);
                    }}
                    className="shrink-0 rounded border px-2 py-0.5 text-[10.5px] font-semibold"
                    style={{ borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-tint)" }}
                  >
                    Show 3D
                  </button>
                )}
              </div>
              <p style={{ color: "var(--text-secondary)" }}>{topic.clinicalCase.stem}</p>
              <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                {topic.clinicalCase.question}
              </p>
              <button
                type="button"
                onClick={() => setShowCaseAnswer((v) => !v)}
                className="touch-target-sm rounded border px-2.5 py-1 text-[11px] font-semibold"
                style={{ borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-tint)" }}
              >
                {showCaseAnswer ? "Hide Answer" : "Reveal Answer"}
              </button>
              {showCaseAnswer && (
                <div className="space-y-1 border-t pt-2" style={{ borderColor: "var(--border-hairline)" }}>
                  <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    {topic.clinicalCase.answer}
                  </div>
                  <p style={{ color: "var(--text-secondary)" }}>{topic.clinicalCase.explanation}</p>
                </div>
              )}
            </section>

            {/* CBME MCQs */}
            <section className="space-y-2.5">
              <h3 className="text-[10.5px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                CBME Self-Check MCQs ({topic.mcqs.length})
              </h3>
              {topic.mcqs.map((q, qIdx) => {
                const picked = mcqAnswers[q.id];
                const isRight = picked === q.correctId;
                return (
                  <div
                    key={q.id}
                    className="space-y-2 rounded-md border p-3"
                    style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                        {qIdx + 1}. {q.prompt}
                      </p>
                      <span className="shrink-0 font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                        {q.cbmeCode}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const chosen = picked === opt.id;
                        const correct = opt.id === q.correctId;
                        let border = "var(--border-hairline)";
                        let bg = "var(--surface-panel)";
                        if (picked && correct) {
                          border = "#22a06b";
                          bg = "rgba(34,160,107,0.12)";
                        } else if (picked && chosen && !correct) {
                          border = "#dc2626";
                          bg = "rgba(220,38,38,0.12)";
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={Boolean(picked)}
                            onClick={() => {
                              triggerHaptic(correct ? "success" : "error");
                              const nextAnswers = { ...mcqAnswers, [q.id]: opt.id };
                              setMcqAnswers(nextAnswers);
                              const totalCorrect = topic.mcqs.filter((item) => nextAnswers[item.id] === item.correctId).length;
                              if (Object.keys(nextAnswers).length === topic.mcqs.length) {
                                setProgressMap(
                                  recordTopicPractice(topic.id, {
                                    mcqScore: totalCorrect,
                                    mcqTotal: topic.mcqs.length,
                                  })
                                );
                              }
                            }}
                            className="touch-target-y min-h-9 w-full rounded border px-2.5 py-1.5 text-left text-[11.5px] disabled:cursor-default"
                            style={{ borderColor: border, background: bg, color: "var(--text-primary)" }}
                          >
                            {opt.text}
                          </button>
                        );
                      })}
                    </div>
                    {picked && (
                      <div className="space-y-1 pt-0.5 text-[11px]">
                        <div className="inline-flex items-center gap-1 font-semibold" style={{ color: isRight ? "#177b51" : "#b91c1c" }}>
                          {isRight ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          {isRight ? "Correct" : "Review Explanation"}
                        </div>
                        <p style={{ color: "var(--text-secondary)" }}>{q.explanation}</p>
                        <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                          {q.reference}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
