import { ArrowUpRight, CircleDot, Target } from "lucide-react";
import {
  resolveBoneTarget,
  tokenizeAttachmentLinks,
  uniqueBoneRefs,
  type BoneAttachmentRef,
  type MuscleAttachmentEntry,
} from "../data/muscleAttachments";
import type { AtlasManifest, Laterality, SystemSlug } from "../data/types";
import { useAnatomyStore } from "../store/useAnatomyStore";

interface Props {
  attachment: MuscleAttachmentEntry;
  laterality: Laterality;
  manifest: AtlasManifest | null;
  compact?: boolean;
  onFocusBone?: (organId: string, system: SystemSlug) => void;
}

export function MuscleAttachmentsSection({ attachment, laterality, manifest, compact = false, onFocusBone }: Props) {
  const requestFocusOrgan = useAnatomyStore((s) => s.requestFocusOrgan);

  const handleJump = (ref: BoneAttachmentRef) => {
    const target = resolveBoneTarget(ref, manifest, laterality);
    if (!target) return;
    if (onFocusBone) {
      onFocusBone(target.organ_id, target.system);
    } else {
      requestFocusOrgan(target.organ_id, target.system);
    }
  };

  const renderProse = (text: string, refs: BoneAttachmentRef[]) => {
    const segments = tokenizeAttachmentLinks(text, refs);
    return segments.map((seg, idx) => {
      if (seg.kind === "link" && seg.ref) {
        const target = resolveBoneTarget(seg.ref, manifest, laterality);
        if (!target) {
          return <span key={idx}>{seg.text}</span>;
        }
        return (
          <button
            key={`${seg.ref.organId}-${idx}`}
            type="button"
            onClick={() => handleJump(seg.ref!)}
            title={`View ${target.name_en} in 3D`}
            className="inline font-semibold underline decoration-[1.5px] underline-offset-2 transition-opacity hover:opacity-80 focus-visible:rounded-sm"
            style={{ color: "var(--accent)", textDecorationColor: "var(--accent)" }}
          >
            {seg.text}
          </button>
        );
      }
      return <span key={idx}>{seg.text}</span>;
    });
  };

  const renderCard = (
    role: "Origin" | "Insertion",
    prose: string,
    refs: BoneAttachmentRef[],
    accent: string
  ) => {
    const chips = uniqueBoneRefs(refs)
      .map((ref) => ({ ref, target: resolveBoneTarget(ref, manifest, laterality) }))
      .filter((item): item is { ref: BoneAttachmentRef; target: NonNullable<typeof item.target> } => Boolean(item.target));

    const Icon = role === "Origin" ? CircleDot : Target;

    return (
      <div
        className={`rounded-md border border-l-[3px] ${compact ? "px-3 py-2" : "px-3 py-2.5"}`}
        style={{
          borderColor: "var(--border-hairline)",
          borderLeftColor: accent,
          background: "var(--surface-subtle)",
        }}
      >
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span>{role}</span>
        </div>
        <p className={`mt-1 leading-relaxed ${compact ? "text-xs" : "text-[12.5px]"}`} style={{ color: "var(--text-primary)" }}>
          {renderProse(prose, refs)}
        </p>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {chips.map(({ ref, target }) => (
              <button
                key={`${role}-${target.organ_id}`}
                type="button"
                onClick={() => handleJump(ref)}
                className="touch-target-sm inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-medium transition-opacity hover:opacity-85"
                style={{
                  borderColor: "var(--border-strong)",
                  background: "var(--surface-panel)",
                  color: "var(--text-primary)",
                }}
              >
                <span>{target.name_en}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" style={{ color: "var(--accent)" }} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section aria-label="Muscle attachments" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Muscle Attachments
        </h3>
        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
          Click bone names to focus
        </span>
      </div>

      {renderCard("Origin", attachment.origin, attachment.originBones, "var(--accent)")}
      {renderCard("Insertion", attachment.insertion, attachment.insertionBones, "#c97a06")}

      {attachment.partNote && (
        <p className="text-[11px] leading-snug" style={{ color: "var(--text-secondary)" }}>
          {attachment.partNote}
        </p>
      )}
      {attachment.source && (
        <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
          Source: {attachment.source}
        </p>
      )}
    </section>
  );
}
