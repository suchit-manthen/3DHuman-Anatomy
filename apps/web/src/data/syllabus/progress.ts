export type TopicMasteryState = "unstarted" | "studied" | "mastered";

export interface TopicProgressRecord {
  status: TopicMasteryState;
  lastStepId?: string;
  bestMcqScore?: number;
  mcqTotal?: number;
  spotterCorrect?: number;
  spotterTotal?: number;
  updatedAt: string;
}

const STORAGE_KEY = "corpus_mbbs_progress_v1";
let memoryFallbackProgress: Record<string, TopicProgressRecord> = {};

export function loadSyllabusProgress(): Record<string, TopicProgressRecord> {
  if (typeof window === "undefined") return { ...memoryFallbackProgress };
  try {
    if (typeof window.localStorage?.getItem !== "function") {
      return { ...memoryFallbackProgress };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...memoryFallbackProgress };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, TopicProgressRecord>) : {};
  } catch {
    return { ...memoryFallbackProgress };
  }
}

function saveSyllabusProgress(map: Record<string, TopicProgressRecord>) {
  memoryFallbackProgress = { ...map };
  if (typeof window === "undefined") return;
  try {
    if (typeof window.localStorage?.setItem === "function") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Fallback to in-memory map when storage is unavailable
  }
}

export function markTopicStudied(topicId: string, lastStepId?: string): Record<string, TopicProgressRecord> {
  const all = loadSyllabusProgress();
  const prev = all[topicId];
  all[topicId] = {
    ...prev,
    status: prev?.status === "mastered" ? "mastered" : "studied",
    lastStepId: lastStepId ?? prev?.lastStepId,
    updatedAt: new Date().toISOString(),
  };
  saveSyllabusProgress(all);
  return all;
}

export function recordTopicPractice(
  topicId: string,
  patch: { mcqScore?: number; mcqTotal?: number; spotterCorrect?: number; spotterTotal?: number }
): Record<string, TopicProgressRecord> {
  const all = loadSyllabusProgress();
  const prev = all[topicId];
  const bestMcqScore = Math.max(prev?.bestMcqScore ?? 0, patch.mcqScore ?? 0);
  const mcqTotal = patch.mcqTotal ?? prev?.mcqTotal ?? 0;
  const spotterCorrect = Math.max(prev?.spotterCorrect ?? 0, patch.spotterCorrect ?? 0);
  const spotterTotal = patch.spotterTotal ?? prev?.spotterTotal ?? 0;

  const mcqPassed = mcqTotal > 0 && bestMcqScore / mcqTotal >= 0.8;
  const spotterPassed = spotterTotal > 0 && spotterCorrect / spotterTotal >= 0.8;
  const status: TopicMasteryState =
    prev?.status === "mastered" || mcqPassed || spotterPassed ? "mastered" : "studied";

  all[topicId] = {
    ...prev,
    status,
    bestMcqScore,
    mcqTotal,
    spotterCorrect,
    spotterTotal,
    updatedAt: new Date().toISOString(),
  };
  saveSyllabusProgress(all);
  return all;
}
