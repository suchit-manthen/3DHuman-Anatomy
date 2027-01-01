import { HEART_CORONARY_TOPIC } from "./topics/heartCoronary";
import type { StudyTopic, SyllabusRegion } from "./types";

export const SYLLABUS_REGIONS: { id: SyllabusRegion; label: string }[] = [
  { id: "thorax", label: "Thorax" },
  { id: "upper-limb", label: "Upper Limb" },
  { id: "lower-limb", label: "Lower Limb" },
  { id: "abdomen-pelvis", label: "Abdomen & Pelvis" },
  { id: "head-neck", label: "Head & Neck" },
  { id: "neuroanatomy", label: "Neuroanatomy" },
  { id: "general", label: "General" },
];

/**
 * Curated MBBS Study Topics — added one verified flagship module at a time.
 */
export const STUDY_TOPICS: StudyTopic[] = [HEART_CORONARY_TOPIC];

export function getStudyTopicById(id: string | null): StudyTopic | undefined {
  if (!id) return undefined;
  return STUDY_TOPICS.find((t) => t.id === id);
}

/**
 * Reverse lookup for the quiet Inspector -> MBBS Study bridge:
 * Returns the flagship topic that covers a clicked 3D organ_id, if any.
 */
export function findStudyTopicForOrgan(organId: string | null): StudyTopic | undefined {
  if (!organId) return undefined;
  return STUDY_TOPICS.find((t) => t.relatedOrganIds.includes(organId));
}
