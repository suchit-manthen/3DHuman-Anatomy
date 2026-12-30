import { STRUCTURE_CONCEPTS } from "../data/concepts";
import type { StructureConcept, SystemSlug } from "../data/types";

export interface SearchHit {
  concept: StructureConcept;
  score: number;
  matchedTerm?: string;
}

function trigramSet(input: string): Set<string> {
  const padded = `  ${input.toLowerCase().trim()} `;
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  const setA = trigramSet(a);
  const setB = trigramSet(b);
  let overlap = 0;
  setA.forEach((t) => {
    if (setB.has(t)) overlap++;
  });
  return overlap / Math.max(setA.size + setB.size - overlap, 1);
}

export function searchConceptsLocal(query: string, systemFilter?: SystemSlug | null, limit = 14): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return STRUCTURE_CONCEPTS.filter((c) => !systemFilter || c.primarySystem === systemFilter)
      .slice(0, limit)
      .map((concept) => ({ concept, score: 1 }));
  }

  const hits: SearchHit[] = [];
  for (const concept of STRUCTURE_CONCEPTS) {
    if (systemFilter && concept.primarySystem !== systemFilter) continue;
    const candidates = [
      { term: concept.canonicalName, weight: 1.0 },
      { term: concept.latinName, weight: 0.96 },
      ...concept.synonyms.map((s) => ({ term: s, weight: 0.92 })),
      { term: concept.classification, weight: 0.65 },
    ];

    let best = 0;
    let matchedTerm: string | undefined;

    for (const c of candidates) {
      const lower = c.term.toLowerCase();
      let score = 0;
      if (lower === q) score = 1.0 * c.weight;
      else if (lower.startsWith(q)) score = 0.9 * c.weight;
      else if (lower.includes(q)) score = 0.78 * c.weight;
      else score = trigramSimilarity(q, lower) * 0.85 * c.weight;

      if (score > best) {
        best = score;
        matchedTerm = c.term;
      }
    }

    if (best >= 0.22) {
      hits.push({ concept, score: best, matchedTerm });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

const API_BASE = import.meta.env.VITE_API_BASE_URL as string | undefined;

export async function reportAnatomicalError(conceptSlug: string, description: string): Promise<"api" | "local"> {
  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/feedback/error-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concept_slug: conceptSlug, description }),
      });
      if (res.ok) return "api";
    } catch {
      // Fallback to local log when API isn't running
    }
  }
  const existing = JSON.parse(localStorage.getItem("anatomy_error_reports") || "[]") as unknown[];
  existing.push({ conceptSlug, description, createdAt: new Date().toISOString() });
  localStorage.setItem("anatomy_error_reports", JSON.stringify(existing));
  return "local";
}
