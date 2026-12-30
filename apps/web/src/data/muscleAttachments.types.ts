import type { SystemSlug } from "./types";

export interface BoneAttachmentRef {
  /** Exact substring matched inside origin or insertion prose (case-insensitive, longest-first) */
  label: string;
  /** Base organ_id in manifest.json (without _l/_r; resolver matches muscle laterality) */
  organId: string;
  /** Optional system hint for structures outside skeletal (default: skeletal) */
  system?: SystemSlug;
}

export interface MuscleAttachmentEntry {
  origin: string;
  insertion: string;
  originBones: BoneAttachmentRef[];
  insertionBones: BoneAttachmentRef[];
  partNote?: string;
  source?: string;
}
