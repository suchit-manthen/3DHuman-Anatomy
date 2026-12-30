const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "";

export interface ApiSearchHit {
  slug: string;
  canonical_name: string;
  latin_name: string;
  primary_system: string;
  score: number;
}

export async function searchApi(query: string, system?: string | null): Promise<ApiSearchHit[] | null> {
  if (!API_BASE) return null;
  try {
    const params = new URLSearchParams({ q: query, limit: "20" });
    if (system) params.set("system", system);
    const res = await fetch(`${API_BASE}/search?${params.toString()}`);
    if (!res.ok) return null;
    return (await res.json()) as ApiSearchHit[];
  } catch {
    return null;
  }
}

export async function submitQuizAttemptApi(quizSlug: string, answers: Record<string, string>) {
  if (!API_BASE) return null;
  try {
    const res = await fetch(`${API_BASE}/quizzes/${encodeURIComponent(quizSlug)}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function reportAnatomicalErrorApi(conceptSlug: string, description: string): Promise<"api" | "local"> {
  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/feedback/error-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concept_slug: conceptSlug, description }),
      });
      if (res.ok) return "api";
    } catch {
      // Fallback below
    }
  }
  const existing = JSON.parse(localStorage.getItem("anatomy_error_reports") || "[]") as unknown[];
  existing.push({ conceptSlug, description, createdAt: new Date().toISOString() });
  localStorage.setItem("anatomy_error_reports", JSON.stringify(existing));
  return "local";
}
