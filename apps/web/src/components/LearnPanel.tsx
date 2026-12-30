import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { CONCEPT_MAP, QUIZ_BANK } from "../data/concepts";
import type { QuizQuestionItem } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";
import { triggerHaptic } from "../utils/haptics";
import {
  addConceptToDeck,
  getDueConcepts,
  loadFsrsDeck,
  previewIntervals,
  reviewConcept,
  type SerializedCard,
} from "../utils/fsrs";

interface Props {
  pinAttempt: { organId: string; nonce: number } | null;
  deckVersion: number;
  onDeckChange: () => void;
}

export function LearnPanel({ pinAttempt, deckVersion, onDeckChange }: Props) {
  const [subTab, setSubTab] = useState<"quiz" | "fsrs">("quiz");
  const [difficulty, setDifficulty] = useState<0 | 1 | 2 | 3>(0);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<{ correct: boolean; picked: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const [revealedFsrs, setRevealedFsrs] = useState(false);
  const [deck, setDeck] = useState<Record<string, SerializedCard>>(() => loadFsrsDeck());

  const sex = useAnatomyStore((s) => s.sex);
  const setSex = useAnatomyStore((s) => s.setSex);
  const setVisibleSystemsDirect = useAnatomyStore((s) => s.setVisibleSystemsDirect);
  const flyTo = useAnatomyStore((s) => s.flyTo);
  const setQuizState = useAnatomyStore((s) => s.setQuizState);
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);

  useEffect(() => {
    setDeck(loadFsrsDeck());
  }, [deckVersion]);

  const questions = useMemo<QuizQuestionItem[]>(
    () => QUIZ_BANK.filter((q) => difficulty === 0 || q.difficulty === difficulty),
    [difficulty]
  );
  const currentQ = questions[idx];

  useEffect(() => {
    if (subTab !== "quiz" || !currentQ || finished) {
      setQuizState({ quizHighlightIds: [], quizCorrectIds: [], quizWrongId: null, quizAwaitingPin: false });
      return;
    }
    if (currentQ.sexScope === "female" && sex !== "female") setSex("female");
    if (currentQ.sexScope === "male" && sex !== "male") setSex("male");
    setVisibleSystemsDirect(currentQ.presetSystems);
    if (currentQ.cameraHint) flyTo(currentQ.cameraHint.pos, currentQ.cameraHint.target);
    setQuizState({
      quizHighlightIds: currentQ.type === "identify_name" ? currentQ.targetOrganIds : [],
      quizCorrectIds: [],
      quizWrongId: null,
      quizAwaitingPin: currentQ.type === "spatial_pin" && !answered,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab, idx, difficulty, finished]);

  useEffect(() => {
    if (!pinAttempt || !currentQ || currentQ.type !== "spatial_pin" || answered || finished) return;
    const ok = currentQ.targetOrganIds.includes(pinAttempt.organId);

    setAnswered({ correct: ok, picked: pinAttempt.organId });
    if (ok) {
      triggerHaptic("success");
      setScore((s) => s + 1);
      setQuizState({ quizAwaitingPin: false, quizCorrectIds: [pinAttempt.organId], quizWrongId: null });
    } else {
      triggerHaptic("error");
      setMissed((m) => (m.includes(currentQ.targetConceptSlug) ? m : [...m, currentQ.targetConceptSlug]));
      setQuizState({
        quizAwaitingPin: false,
        quizWrongId: pinAttempt.organId,
        quizCorrectIds: currentQ.targetOrganIds,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinAttempt?.nonce]);

  const answerOption = (optId: string) => {
    if (!currentQ || answered) return;
    const ok = optId === currentQ.correctKey;
    setAnswered({ correct: ok, picked: optId });
    if (ok) {
      triggerHaptic("success");
      setScore((s) => s + 1);
      setQuizState({ quizCorrectIds: currentQ.targetOrganIds, quizWrongId: null });
    } else {
      triggerHaptic("error");
      setMissed((m) => (m.includes(currentQ.targetConceptSlug) ? m : [...m, currentQ.targetConceptSlug]));
      setQuizState({ quizWrongId: currentQ.targetOrganIds[0] ?? null });
    }
  };

  const restartQuiz = (newDiff: 0 | 1 | 2 | 3 = difficulty) => {
    setDifficulty(newDiff);
    setIdx(0);
    setScore(0);
    setMissed([]);
    setAnswered(null);
    setFinished(false);
  };

  const dueSlugs = useMemo(() => getDueConcepts(deck), [deck]);
  const dueKey = dueSlugs[0];
  const dueConcept = dueKey ? CONCEPT_MAP[dueKey] : null;
  const intervals = dueKey ? previewIntervals(dueKey, deck) : null;

  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 border-b text-xs font-medium" style={{ borderColor: "var(--border-hairline)" }}>
        <button
          type="button"
          onClick={() => setSubTab("quiz")}
          className="touch-target-y border-b-2 py-2.5"
          style={{ borderColor: subTab === "quiz" ? "var(--accent)" : "transparent", color: subTab === "quiz" ? "var(--text-primary)" : "var(--text-muted)" }}
        >
          Quiz Lab
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab("fsrs");
            setQuizState({ quizHighlightIds: [], quizCorrectIds: [], quizWrongId: null, quizAwaitingPin: false });
          }}
          className="touch-target-y border-b-2 py-2.5 tabular-nums"
          style={{ borderColor: subTab === "fsrs" ? "var(--accent)" : "transparent", color: subTab === "fsrs" ? "var(--text-primary)" : "var(--text-muted)" }}
        >
          FSRS Queue ({dueSlugs.length})
        </button>
      </div>

      <div className="thin-scroll flex-1 overflow-y-auto p-4">
        {subTab === "quiz" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  [0, "All"],
                  [1, "Foundational"],
                  [2, "Intermediate"],
                  [3, "Advanced"],
                ] as const
              ).map(([d, label]) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => restartQuiz(d)}
                  className="touch-target-y rounded border px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    borderColor: difficulty === d ? "var(--accent)" : "var(--border-hairline)",
                    background: difficulty === d ? "var(--accent-tint)" : "transparent",
                    color: "var(--text-primary)",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {finished ? (
              <div className="space-y-3 rounded-md border p-4" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
                <div className="text-base font-semibold">Session complete</div>
                <div className="text-2xl font-semibold tabular-nums" style={{ color: "var(--accent)" }}>
                  {score} / {questions.length}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {missed.length === 0
                    ? "Perfect recall on this difficulty tier."
                    : `${missed.length} structure(s) missed. Add them to your FSRS spaced-repetition queue for scheduled review.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {missed.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        missed.forEach((slug) => addConceptToDeck(slug));
                        onDeckChange();
                        setDeck(loadFsrsDeck());
                        setSubTab("fsrs");
                      }}
                      className="rounded px-3 py-1.5 text-xs font-medium text-white"
                      style={{ background: "var(--accent)" }}
                    >
                      Add missed to FSRS
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => restartQuiz()}
                    className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: "var(--border-strong)", color: "var(--text-primary)" }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restart
                  </button>
                </div>
              </div>
            ) : currentQ ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                  <span>
                    Question {idx + 1} of {questions.length} · <span className="capitalize">{currentQ.type.replace("_", " ")}</span>
                  </span>
                  <span>Score: {score}</span>
                </div>

                <div className="rounded-md border p-3.5" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
                  <p className="text-sm font-medium leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    {currentQ.prompt}
                  </p>
                  {currentQ.type === "spatial_pin" && !answered && (
                    <p className="mt-2 text-xs font-medium" style={{ color: "var(--accent)" }}>
                      Click directly on the structure in the 3D viewport to answer.
                    </p>
                  )}
                </div>

                {currentQ.options && currentQ.options.length > 0 && (
                  <div className="space-y-1.5">
                    {currentQ.options.map((opt) => {
                      const isPicked = answered?.picked === opt.id;
                      const isCorrect = opt.id === currentQ.correctKey;
                      let border = "var(--border-hairline)";
                      let bg = "var(--surface-panel)";
                      if (answered && isCorrect) {
                        border = "#22a06b";
                        bg = "rgba(34,160,107,0.12)";
                      } else if (answered && isPicked && !isCorrect) {
                        border = "#d93d3d";
                        bg = "rgba(217,61,61,0.12)";
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(answered)}
                          onClick={() => answerOption(opt.id)}
                          className="touch-target-y w-full rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors disabled:cursor-default"
                          style={{ borderColor: border, background: bg, color: "var(--text-primary)" }}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                )}

                {answered && (
                  <div
                    className="space-y-2 rounded-md border p-3 text-xs leading-relaxed"
                    style={{
                      borderColor: answered.correct ? "#22a06b" : "#d93d3d",
                      background: answered.correct ? "rgba(34,160,107,0.08)" : "rgba(217,61,61,0.08)",
                    }}
                  >
                    <div className="flex items-center gap-1.5 font-semibold" style={{ color: answered.correct ? "#177b51" : "#b32a2a" }}>
                      {answered.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {answered.correct ? "Correct" : "Incorrect"}
                    </div>
                    <p style={{ color: "var(--text-primary)" }}>{currentQ.explanation}</p>
                    <button
                      type="button"
                      onClick={() => {
                        if (idx + 1 >= questions.length) {
                          setFinished(true);
                          setQuizState({ quizHighlightIds: [], quizCorrectIds: [], quizWrongId: null, quizAwaitingPin: false });
                        } else {
                          setIdx(idx + 1);
                          setAnswered(null);
                        }
                      }}
                      className="rounded px-3 py-1.5 text-xs font-medium text-white"
                      style={{ background: "var(--accent)" }}
                    >
                      {idx + 1 >= questions.length ? "Finish Quiz" : "Next Question"}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        {subTab === "fsrs" && (
          <div className="space-y-3">
            {!dueKey ? (
              <div className="space-y-2 rounded-md border p-4 text-center" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
                <div className="text-sm font-semibold">No cards due right now</div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  Add structures using the <strong>Review</strong> button in the Inspector or after completing a quiz. FSRS schedules intervals automatically to prevent Ease Hell.
                </p>
                <div className="pt-2 text-[11px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
                  Total tracked in deck: {Object.keys(deck).length}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-md border p-3.5" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
                  <div className="text-sm font-semibold">{dueConcept?.canonicalName ?? dueKey.replace(/_/g, " ")}</div>
                  {dueConcept?.latinName && (
                    <div className="font-latin text-xs" style={{ color: "var(--text-muted)" }}>
                      {dueConcept.latinName}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => requestFocusOrgan(dueKey)}
                    className="mt-2 rounded border px-2 py-0.5 text-[11px] font-medium"
                    style={{ borderColor: "var(--border-strong)", color: "var(--accent)" }}
                  >
                    Highlight in 3D
                  </button>
                </div>

                {!revealedFsrs ? (
                  <button
                    type="button"
                    onClick={() => setRevealedFsrs(true)}
                    className="w-full rounded py-2 text-xs font-semibold text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    Reveal Function &amp; Clinical Note
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-2 rounded-md border p-3 text-xs leading-relaxed" style={{ borderColor: "var(--border-hairline)" }}>
                      <p>
                        <strong>Function:</strong> {dueConcept?.function ?? "Recall spatial relations, attachments, vascular supply, and innervation."}
                      </p>
                      {dueConcept?.clinicalNotes && (
                        <p style={{ color: "var(--text-secondary)" }}>
                          <strong>Clinical:</strong> {dueConcept.clinicalNotes}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          [1, "Again", "#c0392b"],
                          [2, "Hard", "#b56a12"],
                          [3, "Good", "#1f8a5b"],
                          [4, "Easy", "#0e8a96"],
                        ] as const
                      ).map(([rating, label, col]) => (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => {
                            triggerHaptic("light");
                            const updated = reviewConcept(dueKey, rating);
                            setDeck(updated);
                            onDeckChange();
                            setRevealedFsrs(false);
                          }}
                          className="touch-target-y flex flex-col items-center rounded border py-2 text-[11px] font-semibold"
                          style={{ borderColor: col, color: col }}
                        >
                          <span>{label}</span>
                          <span className="text-[10px] font-normal tabular-nums opacity-80">{intervals?.[rating]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
