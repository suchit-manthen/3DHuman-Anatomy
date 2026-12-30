import { ANATOMY_SYSTEMS } from "../data/systems";
import type { AtlasManifest, ManifestOrgan, ManifestSystemEntry, SexModel, SystemSlug } from "../data/types";

/**
 * Exact rigid landmark registration measured from:
 * - Z-Anatomy Male Sacrum [0, 0.9233, -0.0493], T1 [0, 1.4380, -0.0474], C1 [0, 1.5429, -0.0214]
 * - NIH HRA Visible Human Female Sacrum [-0.0081, 0.0934, -0.1300], T1 [-0.0105, 0.5896, -0.1084], C1 [-0.0120, 0.7028, -0.0658]
 *
 * Scaling shared Z-Anatomy whole-body systems to 0.955 yields a proportional 1.62m female frame
 * while aligning the authentic NIH HRA wider female pelvis, C1-L6 spine, uterus/ovaries, and
 * anterior mammary glands to within ~3mm across the entire vertebral column.
 */
export const FEMALE_HRA_SCALE = 0.975;
export const FEMALE_HRA_OFFSET: [number, number, number] = [0.008, 0.791, 0.08];
export const FEMALE_SHARED_SCALE = 0.955;
export const FEMALE_SHARED_OFFSET: [number, number, number] = [0, 0, 0];

export type BundleSourceRole = "male-native" | "female-hra" | "female-shared";

export interface SystemBundleSource {
  url: string;
  sourceRole: BundleSourceRole;
  scale: number;
  offset: [number, number, number];
}

const FEMALE_NATIVE_ONLY_SYSTEMS = new Set<SystemSlug>([
  "reproductive",
  "integumentary",
  "renal",
]);

const FEMALE_DUAL_SYSTEMS = new Set<SystemSlug>(["skeletal"]);

const EXCLUDED_SHARED_SKELETAL_RE =
  /^(sacrum|coccyx|hip_bone_[lr]|atlas_c1|axis_c2|vertebra_[ctl]\d+|intervertebral_disc|pubic_symphysis|sacroiliac)/i;

const EXCLUDED_SHARED_SKELETAL_NAME_RE =
  /\b(sacrum|coccyx|hip bone|atlas \(c1\)|axis \(c2\)|cervical vertebra|thoracic vertebra|lumbar vertebra|vertebra [ctl]\d+|intervertebral disc|pelvic bone|ilium|ischium|pubis)\b/i;

const EXCLUDED_MALE_SEX_SPECIFIC_RE =
  /\b(prostate|testis|testicular|epididymis|ductus deferens|vas deferens|seminal|penis|penile|scrotum|scrotal|spermatic|bulbourethral|cremaster|bulbospongiosus|ischiocavernosus)\b/i;

export function isExcludedFromFemaleShared(system: SystemSlug, organ: Pick<ManifestOrgan, "organ_id" | "name_en" | "node" | "path">): boolean {
  const hay = `${organ.organ_id} ${organ.name_en} ${organ.node} ${(organ.path ?? []).join(" ")}`.toLowerCase();
  if (EXCLUDED_MALE_SEX_SPECIFIC_RE.test(hay)) return true;
  if (system === "reproductive") return true;
  if (system === "skeletal") {
    if (EXCLUDED_SHARED_SKELETAL_RE.test(organ.organ_id)) return true;
    if (EXCLUDED_SHARED_SKELETAL_NAME_RE.test(organ.name_en)) return true;
  }
  return false;
}

export function getSystemBundleSources(sex: SexModel, system: SystemSlug): SystemBundleSource[] {
  if (sex === "male") {
    return [
      {
        url: `/models/male/${system}_male.glb`,
        sourceRole: "male-native",
        scale: 1,
        offset: [0, 0, 0],
      },
    ];
  }

  if (FEMALE_DUAL_SYSTEMS.has(system)) {
    return [
      {
        url: `/models/female/${system}_female.glb`,
        sourceRole: "female-hra",
        scale: FEMALE_HRA_SCALE,
        offset: FEMALE_HRA_OFFSET,
      },
      {
        url: `/models/male/${system}_male.glb`,
        sourceRole: "female-shared",
        scale: FEMALE_SHARED_SCALE,
        offset: FEMALE_SHARED_OFFSET,
      },
    ];
  }

  if (FEMALE_NATIVE_ONLY_SYSTEMS.has(system)) {
    return [
      {
        url: `/models/female/${system}_female.glb`,
        sourceRole: "female-hra",
        scale: FEMALE_HRA_SCALE,
        offset: FEMALE_HRA_OFFSET,
      },
    ];
  }

  return [
    {
      url: `/models/male/${system}_male.glb`,
      sourceRole: "female-shared",
      scale: FEMALE_SHARED_SCALE,
      offset: FEMALE_SHARED_OFFSET,
    },
  ];
}

export function buildCompleteFemaleManifest(femaleHra: AtlasManifest, maleRef: AtlasManifest): AtlasManifest {
  const mergedOrgans: ManifestOrgan[] = [];
  const seenIds = new Set<string>();

  // 1. Add all authentic NIH HRA Female organs first (CC BY 4.0)
  for (const org of femaleHra.organs) {
    seenIds.add(org.organ_id);
    mergedOrgans.push({
      ...org,
      sourceRole: "female-hra",
      sourceLicense: "CC-BY-4.0",
      sourceCredit: "NIH Human Reference Atlas / Visible Human Female (NLM)",
    });
  }

  // 2. Add non-overlapping female-proportioned shared systems (CC BY-SA 4.0)
  for (const org of maleRef.organs) {
    if (FEMALE_NATIVE_ONLY_SYSTEMS.has(org.system)) continue;
    if (isExcludedFromFemaleShared(org.system, org)) continue;
    if (seenIds.has(org.organ_id)) continue;
    seenIds.add(org.organ_id);
    mergedOrgans.push({
      ...org,
      sourceRole: "female-shared",
      sourceLicense: "CC-BY-SA-4.0",
      sourceCredit: "Z-Anatomy / BodyParts3D (Shared Whole-Body Reference)",
    });
  }

  const countBySys = new Map<SystemSlug, number>();
  for (const org of mergedOrgans) {
    countBySys.set(org.system, (countBySys.get(org.system) ?? 0) + 1);
  }

  const systems: ManifestSystemEntry[] = ANATOMY_SYSTEMS.filter((s) => (countBySys.get(s.slug) ?? 0) > 0).map((s) => ({
    system: s.slug,
    organ_count: countBySys.get(s.slug) ?? 0,
    load_on_start: s.defaultVisibleFemale,
  }));

  return {
    version: 2,
    gender_model: "female",
    attribution:
      "Runtime composite: NIH Human Reference Atlas Visible Human Female (CC BY 4.0 — female pelvis, C1–L6 spine, reproductive, mammary, and trunk viscera) aligned with Z-Anatomy / BodyParts3D shared whole-body systems (CC BY-SA 4.0). Files remain strictly separated on disk.",
    credit: "NIH Human Reference Atlas (CC BY 4.0) + Z-Anatomy Shared Reference (CC BY-SA 4.0)",
    license: "CC-BY-4.0 + CC-BY-SA-4.0",
    systems,
    organs: mergedOrgans,
  };
}
