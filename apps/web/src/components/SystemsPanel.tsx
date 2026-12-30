import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Compass, Eye, EyeOff, Focus, Loader2, Scale, Search } from "lucide-react";
import { ANATOMY_SYSTEMS, BODY_REGIONS, STUDY_TOURS } from "../data/systems";
import type { ManifestOrgan, SystemSlug } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";

export function SystemsPanel() {
  const [tab, setTab] = useState<"systems" | "regions" | "tours">("systems");
  const [expandedSys, setExpandedSys] = useState<SystemSlug | null>("skeletal");
  const [treeFilter, setTreeFilter] = useState("");

  const manifest = useAnatomyStore((s) => s.manifest);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const systemOpacity = useAnatomyStore((s) => s.systemOpacity);
  const loadingProgress = useAnatomyStore((s) => s.loadingProgress);
  const toggleSystem = useAnatomyStore((s) => s.toggleSystem);
  const setSystemOpacity = useAnatomyStore((s) => s.setSystemOpacity);
  const soloSystem = useAnatomyStore((s) => s.soloSystem);
  const vesselFilter = useAnatomyStore((s) => s.vesselFilter);
  const setVesselFilter = useAnatomyStore((s) => s.setVesselFilter);
  const showInvestingFascia = useAnatomyStore((s) => s.showInvestingFascia);
  const toggleInvestingFascia = useAnatomyStore((s) => s.toggleInvestingFascia);
  const selectedOrganId = useAnatomyStore((s) => s.selectedOrganId);
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);
  const focusRegion = useAnatomyStore((s) => s.focusRegion);
  const sex = useAnatomyStore((s) => s.sex);
  const setSex = useAnatomyStore((s) => s.setSex);
  const startTour = useAnatomyStore((s) => s.startTour);
  const setVisibleSystemsDirect = useAnatomyStore((s) => s.setVisibleSystemsDirect);
  const flyTo = useAnatomyStore((s) => s.flyTo);
  const setMode = useAnatomyStore((s) => s.setMode);

  const countBySys = useMemo(() => {
    const map = new Map<SystemSlug, number>();
    manifest?.systems.forEach((s) => map.set(s.system, s.organ_count));
    return map;
  }, [manifest]);

  const organsBySys = useMemo(() => {
    const map = new Map<SystemSlug, ManifestOrgan[]>();
    if (!manifest) return map;
    for (const org of manifest.organs) {
      const list = map.get(org.system) ?? [];
      list.push(org);
      map.set(org.system, list);
    }
    map.forEach((list) => list.sort((a, b) => a.name_en.localeCompare(b.name_en)));
    return map;
  }, [manifest]);

  const availableSystems = useMemo(() => {
    if (!manifest) return ANATOMY_SYSTEMS;
    const set = new Set(manifest.systems.map((s) => s.system));
    return ANATOMY_SYSTEMS.filter((s) => set.has(s.slug));
  }, [manifest]);

  return (
    <div className="flex h-full flex-col">
      {/* Sub-navigation */}
      <div className="grid grid-cols-3 border-b text-xs font-medium" style={{ borderColor: "var(--border-hairline)" }}>
        {(["systems", "regions", "tours"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className="touch-target-y border-b-2 py-2.5 capitalize"
            style={{
              borderColor: tab === t ? "var(--accent)" : "transparent",
              color: tab === t ? "var(--text-primary)" : "var(--text-muted)",
              fontWeight: tab === t ? 600 : 500,
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Female scope note */}
      {sex === "female" && (
        <div
          className="border-b px-3 py-2 text-[11px] leading-snug"
          style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-secondary)" }}
        >
          <strong>Complete Female Atlas</strong> — NIH HRA female pelvis, C1–L6 spine, reproductive, breast &amp; viscera (CC BY 4.0) aligned with shared whole-body systems (CC BY-SA 4.0).
        </div>
      )}

      {tab === "systems" && (
        <div className="border-b px-2.5 py-2" style={{ borderColor: "var(--border-hairline)" }}>
          <div className="flex items-center gap-1.5 rounded border px-2 py-1 text-xs" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--text-muted)" }} />
            <input
              type="text"
              value={treeFilter}
              onChange={(e) => setTreeFilter(e.target.value)}
              placeholder="Filter structure tree..."
              aria-label="Filter structure tree"
              className="w-full bg-transparent text-xs outline-none"
              style={{ color: "var(--text-primary)" }}
            />
          </div>
        </div>
      )}

      <div className="thin-scroll flex-1 overflow-y-auto p-2">
        {tab === "systems" && (
          <ul role="tree" aria-label="Anatomical systems and structure tree" className="space-y-1">
            {availableSystems.map((sys) => {
              const vis = visibleSystems[sys.slug];
              const op = systemOpacity[sys.slug] ?? 1;
              const isOpen = expandedSys === sys.slug || treeFilter.trim().length > 1;
              const loadingPct = loadingProgress[sys.slug];
              const allChildren = organsBySys.get(sys.slug) ?? [];
              const q = treeFilter.trim().toLowerCase();
              const filteredChildren = q
                ? allChildren.filter((o) => o.name_en.toLowerCase().includes(q) || (o.ta2_latin || "").toLowerCase().includes(q))
                : allChildren;

              if (q && filteredChildren.length === 0) return null;

              return (
                <li
                  key={sys.slug}
                  role="treeitem"
                  aria-expanded={isOpen}
                  className="rounded-md border"
                  style={{
                    borderColor: vis ? "var(--border-hairline)" : "transparent",
                    background: vis ? "var(--surface-subtle)" : "transparent",
                  }}
                >
                  <div className="flex items-center gap-1 px-1.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => setExpandedSys(isOpen ? null : sys.slug)}
                      className="touch-target-sm flex h-6 w-5 shrink-0 items-center justify-center rounded hover:opacity-80"
                      style={{ color: "var(--text-muted)" }}
                      aria-label={`${isOpen ? "Collapse" : "Expand"} ${sys.name}`}
                    >
                      {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </button>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: sys.accentHex, opacity: vis ? 1 : 0.35 }} />
                    <button
                      type="button"
                      onClick={() => toggleSystem(sys.slug)}
                      className="touch-target-y min-w-0 flex-1 truncate text-left text-[12.5px] font-medium"
                      style={{ color: vis ? "var(--text-primary)" : "var(--text-muted)" }}
                    >
                      {sys.shortName}
                    </button>
                    <span className="shrink-0 text-[10px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {loadingPct !== undefined ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: "var(--accent)" }} />
                      ) : (
                        countBySys.get(sys.slug) ?? allChildren.length
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => soloSystem(sys.slug)}
                      title={`Solo ${sys.name}`}
                      aria-label={`Solo ${sys.name}`}
                      className="touch-target-sm flex h-6 w-5 shrink-0 items-center justify-center rounded hover:opacity-80"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Focus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSystem(sys.slug)}
                      aria-label={`${vis ? "Hide" : "Show"} ${sys.name}`}
                      className="touch-target-sm flex h-6 w-5 shrink-0 items-center justify-center rounded"
                      style={{ color: vis ? "var(--accent)" : "var(--text-muted)" }}
                    >
                      {vis ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {vis && (
                    <div className="flex items-center gap-2 px-3 pb-2">
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={op}
                        onChange={(e) => setSystemOpacity(sys.slug, Number(e.target.value))}
                        aria-label={`${sys.name} opacity`}
                        className="clinical-slider flex-1"
                      />
                      <span className="w-8 text-right text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                        {Math.round(op * 100)}%
                      </span>
                    </div>
                  )}

                  {vis && sys.slug === "cardiovascular" && (
                    <div className="flex gap-1 px-3 pb-2">
                      {(["all", "artery", "vein"] as const).map((vf) => (
                        <button
                          key={vf}
                          type="button"
                          onClick={() => setVesselFilter(vf)}
                          className="flex-1 rounded border py-0.5 text-[11px] font-medium capitalize"
                          style={{
                            borderColor: vesselFilter === vf ? "var(--accent)" : "var(--border-hairline)",
                            background: vesselFilter === vf ? "var(--accent-tint)" : "var(--surface-panel)",
                            color: vesselFilter === vf ? "var(--accent)" : "var(--text-primary)",
                          }}
                        >
                          {vf === "all" ? "All" : vf === "artery" ? "Arteries" : "Veins"}
                        </button>
                      ))}
                    </div>
                  )}

                  {vis && sys.slug === "muscular" && (
                    <div className="flex gap-1 px-3 pb-2">
                      {(
                        [
                          [false, "Muscles Only"],
                          [true, "+ Investing Fascia"],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            if (showInvestingFascia !== val) toggleInvestingFascia();
                          }}
                          className="flex-1 rounded border py-0.5 text-[11px] font-medium"
                          style={{
                            borderColor: showInvestingFascia === val ? "var(--accent)" : "var(--border-hairline)",
                            background: showInvestingFascia === val ? "var(--accent-tint)" : "var(--surface-panel)",
                            color: showInvestingFascia === val ? "var(--accent)" : "var(--text-primary)",
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {isOpen && filteredChildren.length > 0 && (
                    <ul role="group" className="max-h-60 overflow-y-auto border-t px-2 py-1.5 thin-scroll" style={{ borderColor: "var(--border-hairline)" }}>
                      {filteredChildren.slice(0, 80).map((org) => {
                        const active = selectedOrganId === org.organ_id;
                        return (
                          <li key={org.organ_id} role="treeitem" aria-selected={active}>
                            <button
                              type="button"
                              onClick={() => requestFocusOrgan(org.organ_id, sys.slug)}
                              className="w-full truncate rounded px-2 py-1 text-left text-xs transition-colors"
                              style={{
                                background: active ? "var(--accent-tint)" : "transparent",
                                color: active ? "var(--accent)" : "var(--text-secondary)",
                                fontWeight: active ? 600 : 400,
                              }}
                            >
                              {org.name_en}
                            </button>
                          </li>
                        );
                      })}
                      {filteredChildren.length > 80 && (
                        <li className="px-2 py-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          Showing 80 of {filteredChildren.length} — type above or press Ctrl+K to narrow.
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {tab === "regions" && (
          <div className="space-y-1.5">
            {BODY_REGIONS.map((reg) => (
              <button
                key={reg.slug}
                type="button"
                onClick={() => {
                  if (sex !== "male") setSex("male");
                  focusRegion(reg.slug, reg.cameraPosition, reg.cameraTarget);
                }}
                className="flex w-full items-center justify-between rounded-md border px-3 py-2.5 text-left text-sm font-medium hover:opacity-90"
                style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-primary)" }}
              >
                <span>{reg.name}</span>
                <Compass className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
              </button>
            ))}
          </div>
        )}

        {tab === "tours" && (
          <div className="space-y-2">
            {STUDY_TOURS.map((tour) => (
              <div
                key={tour.id}
                className="rounded-md border p-3"
                style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}
              >
                <div className="text-sm font-semibold">{tour.title}</div>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {tour.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (tour.sex !== "both" && sex !== tour.sex) setSex(tour.sex);
                    const first = tour.steps[0];
                    setVisibleSystemsDirect(first.visibleSystems);
                    requestFocusOrgan(first.organId, first.visibleSystems[0]);
                    if (first.camera) flyTo(first.camera.pos, first.camera.target);
                    startTour(tour.id);
                    setMode("atlas");
                  }}
                  className="mt-2.5 rounded px-2.5 py-1 text-xs font-medium text-white"
                  style={{ background: "var(--accent)" }}
                >
                  Start tour ({tour.steps.length} steps)
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile-only entry point for Licenses & Attribution */}
      <div className="shrink-0 border-t px-2.5 py-2 sm:hidden" style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)" }}>
        <button
          type="button"
          onClick={() => setMode("licenses")}
          className="touch-target-y flex w-full items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium"
          style={{ borderColor: "var(--border-strong)", background: "var(--surface-panel)", color: "var(--text-secondary)" }}
        >
          <Scale className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
          Licenses &amp; Attribution
        </button>
      </div>
    </div>
  );
}
