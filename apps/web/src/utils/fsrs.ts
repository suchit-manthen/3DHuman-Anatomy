import { createEmptyCard, fsrs, generatorParameters, Rating, type Card } from "ts-fsrs";

const STORAGE_KEY = "corpus_atlas_fsrs_v1";

const scheduler = fsrs(generatorParameters({ enable_fuzz: true, maximum_interval: 365 }));

export interface SerializedCard {
  conceptSlug: string;
  card: {
    due: string;
    stability: number;
    difficulty: number;
    elapsed_days: number;
    scheduled_days: number;
    reps: number;
    lapses: number;
    state: number;
    last_review?: string;
  };
}

function hydrateCard(raw: SerializedCard["card"]): Card {
  return {
    ...raw,
    due: new Date(raw.due),
    last_review: raw.last_review ? new Date(raw.last_review) : undefined,
  } as Card;
}

function serializeCard(conceptSlug: string, card: Card): SerializedCard {
  return {
    conceptSlug,
    card: {
      due: card.due.toISOString(),
      stability: card.stability,
      difficulty: card.difficulty,
      elapsed_days: card.elapsed_days,
      scheduled_days: card.scheduled_days,
      reps: card.reps,
      lapses: card.lapses,
      state: card.state,
      last_review: card.last_review ? card.last_review.toISOString() : undefined,
    },
  };
}

let memoryFallbackDeck: Record<string, SerializedCard> = {};

export function loadFsrsDeck(): Record<string, SerializedCard> {
  try {
    if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    }
    return { ...memoryFallbackDeck };
  } catch {
    return { ...memoryFallbackDeck };
  }
}

export function saveFsrsDeck(deck: Record<string, SerializedCard>) {
  memoryFallbackDeck = { ...deck };
  try {
    if (typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
    }
  } catch {
    // Fallback to in-memory deck when storage is unavailable
  }
}

export function addConceptToDeck(conceptSlug: string): Record<string, SerializedCard> {
  const deck = loadFsrsDeck();
  if (!deck[conceptSlug]) {
    deck[conceptSlug] = serializeCard(conceptSlug, createEmptyCard(new Date()));
    saveFsrsDeck(deck);
  }
  return deck;
}

export function reviewConcept(conceptSlug: string, rating: 1 | 2 | 3 | 4): Record<string, SerializedCard> {
  const deck = loadFsrsDeck();
  const current = deck[conceptSlug] ? hydrateCard(deck[conceptSlug].card) : createEmptyCard(new Date());
  const now = new Date();
  const record = scheduler.repeat(current, now);
  const map: Record<1 | 2 | 3 | 4, Rating> = {
    1: Rating.Again,
    2: Rating.Hard,
    3: Rating.Good,
    4: Rating.Easy,
  };
  const next = record[map[rating] as keyof typeof record];
  if (next && "card" in next) {
    deck[conceptSlug] = serializeCard(conceptSlug, next.card);
    saveFsrsDeck(deck);
  }
  return deck;
}

export function getDueConcepts(deck: Record<string, SerializedCard>): string[] {
  const now = Date.now();
  return Object.values(deck)
    .filter((entry) => new Date(entry.card.due).getTime() <= now)
    .sort((a, b) => new Date(a.card.due).getTime() - new Date(b.card.due).getTime())
    .map((entry) => entry.conceptSlug);
}

export function previewIntervals(conceptSlug: string, deck: Record<string, SerializedCard>): Record<1 | 2 | 3 | 4, string> {
  const current = deck[conceptSlug] ? hydrateCard(deck[conceptSlug].card) : createEmptyCard(new Date());
  const now = new Date();
  const rec = scheduler.repeat(current, now);
  const fmt = (days: number) => (days <= 0 ? "<1d" : days === 1 ? "1d" : days < 30 ? `${days}d` : `${Math.round(days / 30)}mo`);
  return {
    1: fmt(rec[Rating.Again].card.scheduled_days),
    2: fmt(rec[Rating.Hard].card.scheduled_days),
    3: fmt(rec[Rating.Good].card.scheduled_days),
    4: fmt(rec[Rating.Easy].card.scheduled_days),
  };
}
