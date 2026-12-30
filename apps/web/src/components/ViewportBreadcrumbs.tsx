import { ChevronRight } from "lucide-react";
import { SYSTEM_MAP } from "../data/systems";
import { useAnatomyStore } from "../store/useAnatomyStore";

export function ViewportBreadcrumbs() {
  const sex = useAnatomyStore((s) => s.sex);
  const manifest = useAnatomyStore((s) => s.manifest);
  const selectedInfo = useAnatomyStore((s) => s.selectedInfo);
  const soloSystem = useAnatomyStore((s) => s.soloSystem);

  return (
    <div className="pointer-events-none absolute left-13 top-3 z-20 hidden max-w-[calc(100%-6.5rem)] items-center sm:flex">
      <div
        className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px]"
        style={{
          background: "var(--surface-panel)",
          borderColor: "var(--border-hairline)",
          color: "var(--text-secondary)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        }}
      >
        <span className="shrink-0 font-semibold" style={{ color: "var(--text-primary)" }}>
          {sex === "female" ? "Female Whole-Body" : "Male Whole-Body"}
        </span>
        {manifest && (
          <span className="hidden shrink-0 tabular-nums xl:inline" style={{ color: "var(--text-muted)" }}>
            · {manifest.organs.length.toLocaleString()} structures · {manifest.license}
          </span>
        )}
        {selectedInfo && (
          <>
            <ChevronRight className="h-3 w-3 shrink-0" style={{ color: "var(--text-muted)" }} />
            <button
              type="button"
              onClick={() => soloSystem(selectedInfo.system)}
              className="shrink-0 hover:underline"
              style={{ color: "var(--accent)" }}
            >
              {SYSTEM_MAP[selectedInfo.system]?.shortName}
            </button>
            <ChevronRight className="h-3 w-3 shrink-0" style={{ color: "var(--text-muted)" }} />
            <span className="min-w-0 truncate font-medium" style={{ color: "var(--text-primary)" }}>
              {selectedInfo.displayName}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
