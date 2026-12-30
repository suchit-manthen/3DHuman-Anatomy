export type SexModel = "male" | "female";

export type SystemSlug =
  | "skeletal"
  | "articular"
  | "muscular"
  | "cardiovascular"
  | "nervous"
  | "respiratory"
  | "digestive"
  | "renal"
  | "reproductive"
  | "endocrine"
  | "lymphatic"
  | "regional"
  | "integumentary";

export type RegionSlug =
  | "head-neck"
  | "thorax"
  | "abdomen"
  | "pelvis"
  | "upper-limb"
  | "lower-limb"
  | "back";

export type Laterality = "left" | "right" | "midline" | "bilateral";

export type MicroInsetSlug =
  | "skin-strata"
  | "capillary-bed"
  | "nephron"
  | "alveolus"
  | "lymph-node";

export type RelationType =
  | "part_of"
  | "articulation"
  | "origin_at"
  | "insertion_at"
  | "arterial_supply"
  | "venous_drainage"
  | "innervated_by"
  | "lymphatic_drainage"
  | "adjacent_to"
  | "branches_from"
  | "tributary_of";

export interface SystemMeta {
  slug: SystemSlug;
  name: string;
  shortName: string;
  defaultLayerOrder: number; // 1 = deepest, 100 = outermost
  accentHex: string;
  description: string;
  defaultVisibleMale: boolean;
  defaultVisibleFemale: boolean;
}

export interface RegionMeta {
  slug: RegionSlug;
  name: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface StructureRelation {
  targetSlug: string;
  type: RelationType;
  label?: string;
}

export interface StructureConcept {
  slug: string;
  canonicalName: string;
  latinName: string;
  primarySystem: SystemSlug | "circulatory" | "urinary";
  secondarySystems?: (SystemSlug | "circulatory" | "urinary")[];
  regions: RegionSlug[];
  classification: string;
  vesselKind?: "artery" | "vein" | "heart";
  difficultyTier: 1 | 2 | 3;
  layerDepthRank: number;
  synonyms: string[];
  location: string;
  description: string;
  function: string;
  clinicalNotes: string;
  relations: StructureRelation[];
  microInset?: MicroInsetSlug;
  fmaId: string | null;
  uberonId: string | null;
  contentLicense: "CC-BY-4.0" | "CC-BY-SA-4.0";
  reviewStatus: "seed_reference" | "draft" | "clinically_reviewed";
}

export interface ManifestSystemEntry {
  system: SystemSlug;
  organ_count: number;
  load_on_start: boolean;
}

export interface ManifestOrgan {
  organ_id: string;
  ta2_latin: string;
  name_en: string;
  system: SystemSlug;
  mesh_file: string;
  node: string;
  path: string[];
  sourceRole?: "male-native" | "female-hra" | "female-shared";
  sourceLicense?: "CC-BY-4.0" | "CC-BY-SA-4.0";
  sourceCredit?: string;
}

export interface AtlasManifest {
  version: number;
  gender_model: SexModel;
  attribution: string;
  credit: string;
  license: string;
  systems: ManifestSystemEntry[];
  organs: ManifestOrgan[];
}

export interface ResolvedOrganInfo {
  organId: string;
  displayName: string;
  latinName: string;
  system: SystemSlug;
  laterality: Laterality;
  path: string[];
  classification: string;
  location: string;
  description: string;
  functionText: string;
  clinicalNotes: string;
  relations: StructureRelation[];
  microInset?: MicroInsetSlug;
  fmaId: string | null;
  uberonId: string | null;
  sourceCredit: string;
  license: string;
  reviewStatus: string;
  variantNote?: string;
  curatedSlug?: string;
}

export interface QuizQuestionItem {
  id: string;
  quizId: string;
  type: "spatial_pin" | "identify_name" | "mcq";
  difficulty: 1 | 2 | 3;
  system: SystemSlug;
  prompt: string;
  targetConceptSlug: string;
  targetOrganIds: string[];
  options?: { id: string; text: string }[];
  correctKey: string;
  explanation: string;
  sexScope?: SexModel | "both";
  presetSystems: SystemSlug[];
  cameraHint?: { pos: [number, number, number]; target: [number, number, number] };
}

export interface StudyTour {
  id: string;
  title: string;
  subtitle: string;
  sex: SexModel | "both";
  difficulty: 1 | 2 | 3;
  steps: {
    organId: string;
    title: string;
    caption: string;
    visibleSystems: SystemSlug[];
    camera?: { pos: [number, number, number]; target: [number, number, number] };
  }[];
}
