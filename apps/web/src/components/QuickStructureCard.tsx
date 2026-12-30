import { AlertTriangle, ArrowRight, EyeOff, Focus, Ruler, Sparkles, X } from "lucide-react";
import { getAnatomicalSize } from "../data/anatomicalSizes";
import { SYSTEM_MAP } from "../data/systems";
import { getTextbookBrief } from "../data/textbookFacts";
import type { ResolvedOrganInfo, SexModel } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";

interface Props {
  info: ResolvedOrganInfo;
  sex?: SexModel;
  onOpenDeepDive: () => void;
  onHide: () => void;
  onIsolate: () => void;
  onClose: () => void;
}

export function QuickStructureCard({ info, sex, onOpenDeepDive, onHide, onIsolate, onClose }: Props) {
  const storeSex = useAnatomyStore((s) => s.sex);
  const activeSex = sex ?? storeSex;
  const sys = SYSTEM_MAP[info.system];
  const brief = getTextbookBrief(info);
  const size = getAnatomicalSize(info, activeSex);

  return (
    <section
      aria-label={`Quick summary for ${info.displayName}`}
      className="atlas-card-enter pointer-events-auto absolute bottom-[122px] left-1/2 z-30 w-[min(320px,calc(100%-20px))] -translate-x-1/2 overflow-hidden rounded-xl border sm:bottom-[120px] xl:left-auto xl:right-3 xl:translate-x-0"
      style={{
        background: "var(--surface-panel)",
        borderColor: "var(--border-strong)",
        boxShadow: "0 18px 42px -12px rgba(10, 18, 28, 0.28), 0 4px 14px rgba(10, 18, 28, 0.12)",
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b px-3.5 py-2.5" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)", background: "var(--surface-subtle)" }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: sys?.accentHex ?? "#ffb81c" }} />
              {sys?.shortName ?? info.system}
            </span>
            {info.laterality !== "midline" && (
              <span
                className="rounded-full border px-1.5 py-0.5 text-[10px] font-medium capitalize"
                style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}
              >
                {info.laterality}
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-[15px] font-semibold leading-tight" style={{ color: "var(--text-primary)" }}>
            {info.displayName}
          </h3>
          {info.latinName && info.latinName.toLowerCase() !== info.displayName.toLowerCase() && (
            <p className="font-latin truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
              {info.latinName}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick info card"
          className="touch-target-sm flex h-7 w-7 shrink-0 items-center justify-center rounded-md border hover:opacity-80"
          style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Crisp Textbook Takeaways */}
      <div className="space-y-2.5 px-3.5 py-3">
        <p className="text-xs font-medium leading-snug" style={{ color: "var(--text-primary)" }}>
          {brief.summary}
        </p>

        {size && (
          <div
            className="inline-flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px]"
            style={{
              borderColor: "var(--border-hairline)",
              background: "var(--surface-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: "var(--text-secondary)" }}>
              <Ruler className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
              {size.label} ({activeSex === "female" ? "Female" : "Male"})
            </span>
            <span className="shrink-0 font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
              {size.formatted}
            </span>
          </div>
        )}

        {info.variantNote && (
          <div
            className="flex items-start gap-1.5 rounded-md border px-2 py-1.5 text-[11px] leading-snug"
            style={{ borderColor: "#d99a26", background: "rgba(217,154,38,0.12)", color: "var(--text-primary)" }}
          >
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
            <span>NLM Visible Human Female L6 donor variant (standard spine: L1–L5).</span>
          </div>
        )}

        <ul className="space-y-1 text-[11px] leading-snug" style={{ color: "var(--text-secondary)" }}>
          {brief.keyBullets.slice(0, 3).map((b, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "#f59e0b" }} />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between pt-1 text-[10px]" style={{ color: "var(--text-muted)" }}>
          <span className="truncate">{brief.referenceSource}</span>
          <span className="shrink-0 font-mono">{info.license}</span>
        </div>

        {/* Action Row */}
        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={onHide}
            title="Hide structure (H)"
            className="touch-target-y inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium hover:opacity-85"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-secondary)" }}
          >
            <EyeOff className="h-3.5 w-3.5" /> Hide
          </button>
          <button
            type="button"
            onClick={onIsolate}
            title="Isolate in full body (I)"
            className="touch-target-y inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium hover:opacity-85"
            style={{ borderColor: "var(--border-hairline)", background: "var(--surface-subtle)", color: "var(--text-secondary)" }}
          >
            <Focus className="h-3.5 w-3.5" /> Isolate
          </button>
          <button
            type="button"
            onClick={onOpenDeepDive}
            className="touch-target-y inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            style={{ background: "var(--accent)" }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Deep Dive
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
