import type { SystemSlug } from "../types";
import type { StudyVisualRole } from "../../scene/materials";
import type { HeartOverlayKind } from "../../scene/HeartAnatomicalOverlays";

export type SyllabusRegion =
  | "general"
  | "upper-limb"
  | "thorax"
  | "lower-limb"
  | "abdomen-pelvis"
  | "head-neck"
  | "neuroanatomy";

export type StudyClarityMode = "focus" | "xray" | "natural";

export type StudyReviewStatus = "draft" | "verified";

export interface StudyPinSpec {
  organId: string;
  label: string;
  role: StudyVisualRole;
  /** Optional custom 3D overlay landmark key (e.g. conduction_sa_node) for exact 0mm pin placement. */
  anchorKey?: string;
}

export interface StudyLegendItem {
  role: StudyVisualRole;
  label: string;
}

export interface StudyStep {
  id: string;
  title: string;
  shortLabel: string;
  kind: "anatomy" | "clinical";
  /** Optional dedicated high-res standalone GLB (e.g. NIH HRA v1.3 HD Heart, 164k tris). */
  standaloneModelUrl?: string;
  /** Optional precision anatomically-anchored 3D overlay (conduction, chordae, arterial thrombus). */
  overlayKind?: HeartOverlayKind;
  /** Outer chamber/wall meshes sliced by the interactive Cutaway slider while keeping inner structures intact. */
  cutawayOrganIds?: string[];
  /** Optional initial Wall Cutaway depth (0..1) so internal valve/conduction dissections open cleanly right away. */
  defaultCutaway?: number;
  /** Maps exact manifest or standalone GLB organ_id -> semantic human-vision visual role. */
  roles: Record<string, StudyVisualRole>;
  /** Meshes whose union bounding box the camera frames cleanly. */
  focusOrganIds: string[];
  /** Concise step-scoped 3D leader-line pins (hidden automatically in Spotter mode). */
  pins: StudyPinSpec[];
  legend: StudyLegendItem[];
  cameraDir: [number, number, number];
  cameraPadding?: number;
  minCameraDist?: number;
  summary: string;
  keyPoint: string;
  clinicalTakeaway?: string;
}

export interface StudyOrganChip {
  organId: string;
  label: string;
  stepId?: string;
}

export interface StudyNoteSection {
  id: string;
  heading: string;
  defaultOpen?: boolean;
  bullets: string[];
  organRefs?: StudyOrganChip[];
}

export interface StudyVivaItem {
  question: string;
  answer: string;
}

export interface StudySpotterItem {
  id: string;
  organId: string;
  role: StudyVisualRole;
  contextOrganIds: string[];
  cameraDir: [number, number, number];
  answer: string;
  options: string[];
  hint: string;
  explanation: string;
}

export interface StudyClinicalCase {
  title: string;
  stem: string;
  question: string;
  answer: string;
  explanation: string;
  relatedStepId?: string;
}

export interface StudyMcq {
  id: string;
  cbmeCode: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctId: string;
  explanation: string;
  reference: string;
}

export interface StudyTopic {
  id: string;
  region: SyllabusRegion;
  regionLabel: string;
  paper: "I" | "II";
  cbmeCodes: string[];
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  reviewStatus: StudyReviewStatus;
  /** Primary 3D systems required in Focus/Natural mode. */
  systems: SystemSlug[];
  /** Additional systems loaded when user enables X-Ray landmark context (e.g. skeletal cage). */
  xraySystems: SystemSlug[];
  /** Default anatomical container meshes rendered as translucent glass when not explicitly roled. */
  contextOrganIds: string[];
  /** All organ IDs covered by this topic (used for Inspector -> MBBS Study quick jump). */
  relatedOrganIds: string[];
  defaultStepId: string;
  diagram?: "heart-coronary";
  atAGlance: { label: string; value: string }[];
  steps: StudyStep[];
  notes: StudyNoteSection[];
  viva: StudyVivaItem[];
  spotters: StudySpotterItem[];
  clinicalCase: StudyClinicalCase;
  mcqs: StudyMcq[];
  fsrsConcepts: string[];
  references: string[];
}
