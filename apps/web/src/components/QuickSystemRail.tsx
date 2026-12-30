import { ANATOMY_SYSTEMS } from "../data/systems";
import { useAnatomyStore } from "../store/useAnatomyStore";

export function QuickSystemRail() {
  const manifest = useAnatomyStore((s) => s.manifest);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const toggleSystem = useAnatomyStore((s) => s.toggleSystem);
  const loadingProgress = useAnatomyStore((s) => s.loadingProgress);

  const availableSet = manifest
    ? new Set(manifest.systems.map((s) => s.system))
    : new Set(ANATOMY_SYSTEMS.map((s) => s.slug));

  const systems = ANATOMY_SYSTEMS.filter((s) => availableSet.has(s.slug));

  return (
    <aside
      aria-label="Quick system toggles"
      className="thin-scroll z-20 flex h-full w-11 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r py-2"
      style={{ background: "var(--surface-panel)", borderColor: "var(--border-hairline)" }}
    >
      {systems.map((sys) => {
        const active = visibleSystems[sys.slug];
        const loading = loadingProgress[sys.slug] !== undefined;
        return (
          <button
            key={sys.slug}
            type="button"
            onClick={() => toggleSystem(sys.slug)}
            title={`${sys.name} (${active ? "Visible" : "Hidden"})`}
            aria-label={`Toggle ${sys.name}`}
            aria-pressed={active}
            className="touch-target-sm relative flex h-8 w-8 items-center justify-center rounded-md border text-[10px] font-semibold transition-colors"
            style={{
              borderColor: active ? "var(--accent)" : "transparent",
              background: active ? "var(--accent-tint)" : "transparent",
              color: active ? "var(--text-primary)" : "var(--text-muted)",
            }}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${loading ? "animate-pulse" : ""}`}
              style={{ background: sys.accentHex, opacity: active ? 1 : 0.35 }}
            />
          </button>
        );
      })}
    </aside>
  );
}
