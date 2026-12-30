import { ArrowUpRight, Zap } from "lucide-react";
import { resolveNerveTarget, type MuscleInnervationEntry } from "../data/muscleInnervation";
import type { AtlasManifest, Laterality, SystemSlug } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";

interface Props {
  innervation: MuscleInnervationEntry | null;
  laterality: Laterality;
  manifest: AtlasManifest | null;
  onFocusNerve?: (organId: string, system: SystemSlug) => void;
}

export function MuscleInnervationCard({ innervation, laterality, manifest, onFocusNerve }: Props) {
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);

  if (!innervation) {
    return (
      <section aria-label="Innervation">
        <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Innervation
        </h3>
        <p
          className="mt-1.5 rounded-md border px-3 py-2 text-xs leading-relaxed"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--surface-subtle)",
            color: "var(--text-muted)",
          }}
        >
          Verified innervation details are currently unavailable for this structure.
        </p>
      </section>
    );
  }

  const target = resolveNerveTarget(innervation.nerveOrganId, manifest, laterality);

  const handleJump = () => {
    if (!target) return;
    if (onFocusNerve) {
      onFocusNerve(target.organ_id, target.system);
    } else {
      requestFocusOrgan(target.organ_id, target.system);
    }
  };

  return (
    <section aria-label="Innervation">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Innervation
        </h3>
        <span className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
          Motor Supply
        </span>
      </div>

      <div
        className="mt-1.5 space-y-2 rounded-md border border-l-[3px] px-3 py-2.5 text-xs"
        style={{
          borderColor: "var(--border-hairline)",
          borderLeftColor: "var(--nerve-border, #c5961c)",
          background: "var(--surface-subtle)",
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--nerve-accent, #8c6204)" }}>
              <Zap className="h-3.5 w-3.5 shrink-0" />
              <span>Nerve</span>
            </div>
            <div className="mt-0.5 text-[13px] font-semibold leading-snug" style={{ color: "var(--text-primary)" }}>
              {innervation.nerve}
            </div>
          </div>

          {target && (
            <button
              type="button"
              onClick={handleJump}
              title={`View ${target.name_en} in 3D`}
              className="touch-target-sm inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-medium transition-opacity hover:opacity-85"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--surface-panel)",
                color: "var(--text-primary)",
              }}
            >
              <span>View Nerve</span>
              <ArrowUpRight className="h-3 w-3 shrink-0" style={{ color: "var(--accent)" }} />
            </button>
          )}
        </div>

        <div className="border-t pt-2" style={{ borderColor: "var(--border-hairline)" }}>
          <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Nerve Roots:{" "}
          </span>
          <span className="font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {innervation.roots}
          </span>
        </div>

        {innervation.details && (
          <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {innervation.details}
          </p>
        )}

        {innervation.source && (
          <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
            Source: {innervation.source}
          </p>
        )}
      </div>
    </section>
  );
}
