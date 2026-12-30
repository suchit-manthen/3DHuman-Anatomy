import { describe, expect, it } from "vitest";
import type { AtlasManifest } from "../data/types";
import maleManifestJson from "../../public/models/male/manifest.json";
import femaleHraManifestJson from "../../public/models/female/manifest_female.json";
import {
  FEMALE_HRA_OFFSET,
  FEMALE_HRA_SCALE,
  FEMALE_SHARED_SCALE,
  buildCompleteFemaleManifest,
  getSystemBundleSources,
  isExcludedFromFemaleShared,
} from "../scene/femaleComposite";

const maleManifest = maleManifestJson as unknown as AtlasManifest;
const femaleHraManifest = femaleHraManifestJson as unknown as AtlasManifest;

describe("Complete Female Option-B Composite Atlas", () => {
  it("combines authentic NIH HRA Female organs with non-overlapping shared whole-body systems across all 13 systems", () => {
    const complete = buildCompleteFemaleManifest(femaleHraManifest, maleManifest);

    expect(complete.gender_model).toBe("female");
    expect(complete.systems.length).toBe(13);
    expect(complete.organs.length).toBeGreaterThanOrEqual(2500);

    const byId = new Map(complete.organs.map((o) => [o.organ_id, o]));

    // Authentic NIH HRA Female structures retain CC-BY-4.0 provenance
    expect(byId.get("vertebra_l6")?.sourceLicense).toBe("CC-BY-4.0");
    expect(byId.get("vertebra_l6")?.sourceRole).toBe("female-hra");
    expect(byId.get("body_of_uterus")?.sourceLicense).toBe("CC-BY-4.0");
    expect(byId.get("body_of_breast_l")?.sourceLicense).toBe("CC-BY-4.0");

    // Shared whole-body reference structures retain CC-BY-SA-4.0 provenance
    expect(byId.get("frontal_bone")?.sourceLicense).toBe("CC-BY-SA-4.0");
    expect(byId.get("frontal_bone")?.sourceRole).toBe("female-shared");
    expect(byId.get("trachea")?.sourceLicense).toBe("CC-BY-SA-4.0");
    expect(byId.get("diaphragm")?.sourceLicense).toBe("CC-BY-SA-4.0");
    expect(byId.get("femur_r")?.sourceLicense).toBe("CC-BY-SA-4.0");

    // Zero male reproductive organs and zero duplicate male pelvis/spine
    expect(byId.has("prostate")).toBe(false);
    expect(byId.has("testis_l")).toBe(false);
    expect(byId.has("glans_penis")).toBe(false);
    expect(byId.has("hip_bone_r")).toBe(false);
    expect(byId.has("hip_bone_l")).toBe(false);

    // Authentic NIH HRA female pelvis (ilium/ischium/pubis) + sacrum present
    expect(byId.get("ilium_compact_bone_r")?.sourceRole).toBe("female-hra");
    expect(byId.get("sacrum")?.sourceRole).toBe("female-hra");
  });

  it("maps skeletal to dual registered bundles and reproductive exclusively to NIH HRA female", () => {
    const skel = getSystemBundleSources("female", "skeletal");
    expect(skel.length).toBe(2);
    expect(skel[0]).toMatchObject({
      url: "/models/female/skeletal_female.glb",
      sourceRole: "female-hra",
      scale: FEMALE_HRA_SCALE,
      offset: FEMALE_HRA_OFFSET,
    });
    expect(skel[1]).toMatchObject({
      url: "/models/male/skeletal_male.glb",
      sourceRole: "female-shared",
      scale: FEMALE_SHARED_SCALE,
    });

    const repro = getSystemBundleSources("female", "reproductive");
    expect(repro).toHaveLength(1);
    expect(repro[0].url).toBe("/models/female/reproductive_female.glb");

    const resp = getSystemBundleSources("female", "respiratory");
    expect(resp).toHaveLength(1);
    expect(resp[0].url).toBe("/models/male/respiratory_male.glb");
    expect(resp[0].sourceRole).toBe("female-shared");
  });

  it("excludes male spine and hip bones from female-shared skeletal loading", () => {
    const sacrum = maleManifest.organs.find((o) => o.organ_id === "sacrum")!;
    const femur = maleManifest.organs.find((o) => o.organ_id === "femur_r")!;
    const hipR = maleManifest.organs.find((o) => o.organ_id === "hip_bone_r")!;
    expect(isExcludedFromFemaleShared("skeletal", sacrum)).toBe(true);
    expect(isExcludedFromFemaleShared("skeletal", hipR)).toBe(true);
    expect(isExcludedFromFemaleShared("skeletal", femur)).toBe(false);
  });
});
