import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { ANATOMY_SYSTEMS, SYSTEM_MAP } from "../data/systems";
import type { ManifestOrgan, SystemSlug } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";

function scoreOrgan(org: ManifestOrgan, q: string): number {
  const name = org.name_en.toLowerCase();
  const latin = (org.ta2_latin || "").toLowerCase();
  const pathStr = org.path.join(" ").toLowerCase();
  if (name === q) return 1.0;
  if (name.startsWith(q)) return 0.94;
  if (name.includes(q)) return 0.85;
  if (latin.includes(q)) return 0.78;
  if (pathStr.includes(q)) return 0.65;
  // Simple trigram overlap for typos like "sternocladomastoid"
  if (q.length >= 4) {
    let matches = 0;
    const total = q.length - 2;
    for (let i = 0; i < total; i++) {
      if (name.includes(q.slice(i, i + 3)) || latin.includes(q.slice(i, i + 3))) matches++;
    }
    const ratio = matches / total;
    if (ratio >= 0.45) return ratio * 0.72;
  }
  return 0;
}

export function SearchModal() {
  const open = useAnatomyStore((s) => s.searchOpen);
  const setOpen = useAnatomyStore((s) => s.setSearchOpen);
  const manifest = useAnatomyStore((s) => s.manifest);
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);
  const setMode = useAnatomyStore((s) => s.setMode);

  const [query, setQuery] = useState("");
  const [sysFilter, setSysFilter] = useState<SystemSlug | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
      setActiveIndex(0);
    } else {
      setQuery("");
    }
  }, [open]);

  const availableSystems = useMemo(() => {
    if (!manifest) return ANATOMY_SYSTEMS;
    const set = new Set(manifest.systems.map((s) => s.system));
    return ANATOMY_SYSTEMS.filter((s) => set.has(s.slug));
  }, [manifest]);

  const hits = useMemo(() => {
    const organs = manifest?.organs ?? [];
    const q = query.trim().toLowerCase();
    const filtered = sysFilter ? organs.filter((o) => o.system === sysFilter) : organs;
    if (!q) {
      return filtered.slice(0, 18).map((organ) => ({ organ, score: 1 }));
    }
    const scored: { organ: ManifestOrgan; score: number }[] = [];
    for (const organ of filtered) {
      const s = scoreOrgan(organ, q);
      if (s > 0.3) scored.push({ organ, score: s });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 24);
  }, [manifest, query, sysFilter]);

  if (!open) return null;

  const choose = (organ: ManifestOrgan) => {
    requestFocusOrgan(organ.organ_id, organ.system);
    setMode("atlas");
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-3 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search anatomical structures"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border"
        style={{ background: "var(--surface-panel)", borderColor: "var(--border-strong)", boxShadow: "var(--shadow-float)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b px-3.5 py-2.5" style={{ borderColor: "var(--border-hairline)" }}>
          <Search className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(hits.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && hits[activeIndex]) {
                e.preventDefault();
                choose(hits[activeIndex].organ);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder={`Search ${(manifest?.organs.length ?? 0).toLocaleString()} real structures (English, Latin, e.g. femur, aorta, L6)...`}
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: "var(--text-primary)" }}
            aria-label="Search anatomical structures"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex h-7 w-7 items-center justify-center rounded border"
            style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
            aria-label="Close search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* System filter pills */}
        <div className="thin-scroll flex gap-1.5 overflow-x-auto border-b px-3.5 py-2" style={{ borderColor: "var(--border-hairline)" }}>
          <button
            type="button"
            onClick={() => setSysFilter(null)}
            className="shrink-0 rounded border px-2 py-0.5 text-[11px] font-medium"
            style={{
              borderColor: !sysFilter ? "var(--accent)" : "var(--border-hairline)",
              background: !sysFilter ? "var(--accent-tint)" : "transparent",
              color: "var(--text-primary)",
            }}
          >
            All ({manifest?.organs.length ?? 0})
          </button>
          {availableSystems.map((sys) => (
            <button
              key={sys.slug}
              type="button"
              onClick={() => setSysFilter(sysFilter === sys.slug ? null : sys.slug)}
              className="flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium"
              style={{
                borderColor: sysFilter === sys.slug ? "var(--accent)" : "var(--border-hairline)",
                background: sysFilter === sys.slug ? "var(--accent-tint)" : "transparent",
                color: "var(--text-secondary)",
              }}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: sys.accentHex }} />
              {sys.shortName}
            </button>
          ))}
        </div>

        <ul className="thin-scroll max-h-[54vh] overflow-y-auto p-1.5" role="listbox">
          {hits.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
              No matching structures in this atlas. Try another term or switch Male / Female model.
            </li>
          ) : (
            hits.map(({ organ, score }, idx) => {
              const sys = SYSTEM_MAP[organ.system];
              const active = idx === activeIndex;
              return (
                <li key={`${organ.organ_id}-${idx}`} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => choose(organ)}
                    className="flex w-full items-center justify-between gap-3 rounded px-3 py-2 text-left text-sm"
                    style={{ background: active ? "var(--surface-subtle)" : "transparent" }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-medium" style={{ color: "var(--text-primary)" }}>
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: sys?.accentHex ?? "#888" }} />
                        <span className="truncate">{organ.name_en}</span>
                      </div>
                      <div className="truncate pl-4 text-xs" style={{ color: "var(--text-muted)" }}>
                        <span className="font-latin">{(organ.ta2_latin || "").replace(/^\(|\)$/g, "")}</span>
                        {organ.path.length > 0 ? ` · ${organ.path.slice(-2).join(" › ")}` : ` · ${sys?.shortName}`}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {Math.round(score * 100)}%
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
