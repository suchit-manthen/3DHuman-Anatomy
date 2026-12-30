import type { AtlasManifest, Laterality, ManifestOrgan, ResolvedOrganInfo } from "./types";
import { normalizeMuscleBaseKey } from "./muscleAttachments";
import type { MuscleInnervationEntry } from "./muscleInnervation.types";
import { UPPER_BODY_INNERVATION } from "./innervationUpperBody";
import { LOWER_AND_TRUNK_INNERVATION } from "./innervationLowerAndTrunk";
import { HEAD_NECK_INNERVATION } from "./innervationHeadNeck";

export type { MuscleInnervationEntry };

export const MUSCLE_INNERVATION: Record<string, MuscleInnervationEntry> = {
  ...UPPER_BODY_INNERVATION,
  ...LOWER_AND_TRUNK_INNERVATION,
  ...HEAD_NECK_INNERVATION,
};

const NON_MUSCLE_RE =
  /fascia|bursa|sheath|aponeurosis|retinaculum|ligament|tract|linea alba|calcaneal tendon|tendon of|common tendinous ring|common flexor tendon|common extensor tendon|tarsus|trochlea|tendinous arch|intermediate tendon|external anal sphincter/i;

/**
 * Returns verified textbook motor innervation (nerve name, spinal roots or cranial
 * nerve designation, and relevant branches/subdivisions) for a muscle, or null
 * when unavailable. Never guesses or fabricates nerve supply.
 */
export function getMuscleInnervation(
  info: Pick<ResolvedOrganInfo, "organId" | "displayName" | "system">
): MuscleInnervationEntry | null {
  const key = normalizeMuscleBaseKey(info.organId, info.displayName);
  if (MUSCLE_INNERVATION[key]) return MUSCLE_INNERVATION[key];
  return null;
}

/**
 * Distinguishes actual muscles (where an explicit "unavailable" note should show
 * if missing) from connective tissues like bursae, fascia, or tendon sheaths.
 */
export function isLikelyMuscleStructure(
  info: Pick<ResolvedOrganInfo, "displayName" | "path" | "system">
): boolean {
  if (info.system !== "muscular") return false;
  const skipPaths = new Set(["Bursae", "Fascia", "Tendon sheaths"]);
  if (info.path.some((p) => skipPaths.has(p))) return false;
  return !NON_MUSCLE_RE.test(info.displayName);
}

/**
 * Resolves an optional nerveOrganId to a real 3D mesh in the active manifest,
 * preferring the same side (left/right) as the selected muscle.
 */
export function resolveNerveTarget(
  nerveOrganId: string | undefined,
  manifest: AtlasManifest | null,
  laterality: Laterality
): ManifestOrgan | null {
  if (!nerveOrganId || !manifest) return null;
  const preferred = laterality === "left" ? "_l" : laterality === "right" ? "_r" : "";
  const alternate = laterality === "left" ? "_r" : "_l";

  if (preferred) {
    const exact = manifest.organs.find((o) => o.organ_id === `${nerveOrganId}${preferred}`);
    if (exact) return exact;
  }
  const midline = manifest.organs.find((o) => o.organ_id === nerveOrganId);
  if (midline) return midline;
  if (alternate) {
    const alt = manifest.organs.find((o) => o.organ_id === `${nerveOrganId}${alternate}`);
    if (alt) return alt;
  }
  return (
    manifest.organs.find(
      (o) => o.system === "nervous" && o.organ_id.startsWith(`${nerveOrganId}_`)
    ) ?? null
  );
}
