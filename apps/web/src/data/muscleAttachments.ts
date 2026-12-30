import type { AtlasManifest, Laterality, ManifestOrgan, ResolvedOrganInfo } from "./types";
import type { BoneAttachmentRef, MuscleAttachmentEntry } from "./muscleAttachments.types";
import { UPPER_BODY_MUSCLE_ATTACHMENTS } from "./musclesUpperBody";
import { LOWER_AND_TRUNK_MUSCLE_ATTACHMENTS } from "./musclesLowerAndTrunk";
import { HEAD_NECK_MUSCLE_ATTACHMENTS } from "./musclesHeadNeck";

export type { BoneAttachmentRef, MuscleAttachmentEntry };

export const MUSCLE_ATTACHMENTS: Record<string, MuscleAttachmentEntry> = {
  ...UPPER_BODY_MUSCLE_ATTACHMENTS,
  ...LOWER_AND_TRUNK_MUSCLE_ATTACHMENTS,
  ...HEAD_NECK_MUSCLE_ATTACHMENTS,
};

/**
 * Normalizes a muscle's organ_id or displayName to a side-agnostic snake_case key
 * so both left/right meshes and Z-Anatomy fallback origin/insertion names match
 * the exact entry without guessing.
 */
export function normalizeMuscleBaseKey(organId: string, displayName = ""): string {
  const cleanId = organId
    .toLowerCase()
    .trim()
    .replace(/_(origin|insertion)_(left|right)$/i, "")
    .replace(/_(o|e)\d*[lr]$/i, "")
    .replace(/\.([oe]\d*[lr]|[lr])$/i, "")
    .replace(/_(l|r)$/i, "")
    .replace(/^_+|_+$/g, "");

  if (MUSCLE_ATTACHMENTS[cleanId]) return cleanId;

  const cleanName = displayName
    .toLowerCase()
    .trim()
    .replace(/^\((.+)\)$/, "$1")
    .replace(/\s*\((origin|insertion),\s*(left|right)\)\s*$/i, "")
    .replace(/\s*\((left|right)\)\s*$/i, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (MUSCLE_ATTACHMENTS[cleanName]) return cleanName;
  return cleanId || cleanName;
}

/**
 * Returns verified textbook Origin & Insertion landmarks for a muscle, or null
 * when not explicitly curated (never fabricates or guesses attachment locations).
 */
export function getMuscleAttachment(
  info: Pick<ResolvedOrganInfo, "organId" | "displayName" | "system">
): MuscleAttachmentEntry | null {
  const key = normalizeMuscleBaseKey(info.organId, info.displayName);
  return MUSCLE_ATTACHMENTS[key] ?? null;
}

/**
 * Resolves a BoneAttachmentRef to an actual 3D ManifestOrgan in the active sex manifest,
 * preferring the exact same laterality (left/right) as the selected muscle.
 */
export function resolveBoneTarget(
  ref: BoneAttachmentRef,
  manifest: AtlasManifest | null,
  laterality: Laterality
): ManifestOrgan | null {
  if (!manifest) return null;
  const preferredSuffix = laterality === "left" ? "_l" : laterality === "right" ? "_r" : "";
  const alternateSuffix = laterality === "left" ? "_r" : "_l";

  const byId = new Map<string, ManifestOrgan>();
  for (const org of manifest.organs) {
    byId.set(org.organ_id, org);
  }

  // 1. Exact same-side match (e.g. Deltoid (right) -> clavicle_r, humerus_r)
  if (preferredSuffix && byId.has(`${ref.organId}${preferredSuffix}`)) {
    return byId.get(`${ref.organId}${preferredSuffix}`)!;
  }
  // 2. Exact midline match (e.g. body_of_sternum, sacrum, mandible, vertebra_c7)
  if (byId.has(ref.organId)) {
    return byId.get(ref.organId)!;
  }
  // 3. Opposite-side fallback when only one side exists
  if (alternateSuffix && byId.has(`${ref.organId}${alternateSuffix}`)) {
    return byId.get(`${ref.organId}${alternateSuffix}`)!;
  }
  // 4. Case-insensitive base name match inside target system
  const sys = ref.system ?? "skeletal";
  const needle = ref.organId.replace(/_/g, " ");
  return (
    manifest.organs.find(
      (o) =>
        o.system === sys &&
        (o.organ_id.startsWith(`${ref.organId}_`) || o.name_en.toLowerCase().includes(needle))
    ) ?? null
  );
}

export interface AttachmentTextSegment {
  kind: "text" | "link";
  text: string;
  ref?: BoneAttachmentRef;
}

/**
 * Splits an Origin or Insertion description into plain text and clickable inline
 * anatomical structure links using longest-match, word-boundary scanning so
 * labels like "spine of the scapula" beat shorter substrings like "scapula".
 */
export function tokenizeAttachmentLinks(
  text: string,
  refs: BoneAttachmentRef[]
): AttachmentTextSegment[] {
  if (!text || refs.length === 0) return [{ kind: "text", text }];

  const sorted = [...refs]
    .filter((r) => r.label.trim().length > 0)
    .sort((a, b) => b.label.length - a.label.length);

  const escaped = sorted.map((r) => r.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(?<![A-Za-z0-9])(${escaped.join("|")})(?![A-Za-z0-9])`, "gi");

  const refByLower = new Map<string, BoneAttachmentRef>();
  for (const r of sorted) {
    if (!refByLower.has(r.label.toLowerCase())) {
      refByLower.set(r.label.toLowerCase(), r);
    }
  }

  const segments: AttachmentTextSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: "text", text: text.slice(lastIndex, match.index) });
    }
    const matched = match[0];
    const ref = refByLower.get(matched.toLowerCase());
    if (ref) {
      segments.push({ kind: "link", text: matched, ref });
    } else {
      segments.push({ kind: "text", text: matched });
    }
    lastIndex = match.index + matched.length;
  }

  if (lastIndex < text.length) {
    segments.push({ kind: "text", text: text.slice(lastIndex) });
  }

  return segments;
}

/**
 * Returns deduplicated bone targets for quick chip navigation under Origin / Insertion.
 */
export function uniqueBoneRefs(refs: BoneAttachmentRef[]): BoneAttachmentRef[] {
  const seen = new Set<string>();
  const out: BoneAttachmentRef[] = [];
  for (const r of refs) {
    if (seen.has(r.organId)) continue;
    seen.add(r.organId);
    out.push(r);
  }
  return out;
}
