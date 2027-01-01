import * as THREE from "three";
import { afterEach, describe, expect, it } from "vitest";
import { resolveOrganInfo } from "../data/enrichment";
import {
  HD_ORGAN_MAP,
  HD_ORGANS,
  findHdOrganForSelection,
  hasHdUpgrade,
} from "../data/hdOrgans";
import type { AtlasManifest } from "../data/types";
import {
  formatLessonNodeLabel,
  isOuterCapsuleSubStructure,
  resolveLessonMaterialKey,
} from "../scene/lessonModelLoader";
import {
  createMaterialPool,
  getSelectionHighlightMaterial,
  getSpotlightGhostMaterial,
  getSpotlightGrade,
  getSpotlightHighlightMaterial,
  getStudyRoleHex,
  getStudyRoleMaterial,
  preserveWorldSpaceDetail,
  resolveTissueMaterialKey,
} from "../scene/materials";
import {
  getHdDeepDiveSnapshot,
  hdDeepDiveActions,
} from "../scene/hdDeepDiveState";

const GLB_MODULES = import.meta.glob("../../public/models/**/*.glb");
const MANIFEST_LOADERS = import.meta.glob("../../public/models/**/*.json");

async function loadJsonAsset<T>(relPath: string): Promise<T> {
  const key = `../../public${relPath}`;
  const loader = MANIFEST_LOADERS[key];
  if (!loader) throw new Error(`Missing manifest JSON asset: ${key}`);
  const mod = (await loader()) as { default: T };
  return mod.default;
}

describe("HD Organs registry integrity", () => {
  it("resolves every hdOrgans.ts URL to a real GLB on disk with unique IDs and CC BY 4.0 separation", async () => {
    const hdManifest = await loadJsonAsset<{
      license: string;
      models: Array<{
        id: string;
        file: string;
        url: string;
        license: string;
        structureCount: number;
        triangleCount: number;
        compressedKB: number;
      }>;
    }>("/models/hd/hd_manifest.json");

    expect(HD_ORGANS.length).toBeGreaterThanOrEqual(28);
    expect(hdManifest.license).toBe("CC-BY-4.0");

    const seenIds = new Set<string>();
    const hdManifestByUrl = new Map(hdManifest.models.map((m) => [m.url, m]));

    for (const entry of HD_ORGANS) {
      expect(seenIds.has(entry.id)).toBe(false);
      seenIds.add(entry.id);
      expect(HD_ORGAN_MAP[entry.id]).toBe(entry);
      expect(entry.license).toBe("CC-BY-4.0");
      expect(entry.url.startsWith("/models/hd/") || entry.url.startsWith("/models/lessons/")).toBe(true);
      expect(entry.triangleCount).toBeGreaterThan(0);
      expect(entry.structureCount).toBeGreaterThan(0);
      expect(entry.compressedKB).toBeGreaterThan(0);

      const globKey = `../../public${entry.url}`;
      expect(globKey in GLB_MODULES, `Missing GLB on disk: ${entry.url}`).toBe(true);

      const manifestEntry = hdManifestByUrl.get(entry.url);
      if (manifestEntry) {
        expect(manifestEntry.license).toBe("CC-BY-4.0");
        expect(manifestEntry.triangleCount).toBe(entry.triangleCount);
        expect(manifestEntry.structureCount).toBe(entry.structureCount);
        expect(Math.abs(manifestEntry.compressedKB - entry.compressedKB)).toBeLessThanOrEqual(0.2);
      }
    }
  });

  it("matches all 3,742 male + female manifest organs with zero unexpected cross-system leaks or L/R inversions", async () => {
    const maleManifest = await loadJsonAsset<AtlasManifest>("/models/male/manifest.json");
    const femaleManifest = await loadJsonAsset<AtlasManifest>("/models/female/manifest_female.json");

    // NIH HRA only publishes Left reference eye/knee, so right-side sub-parts intentionally share them;
    // Z-Anatomy places laryngeal cartilages in skeletal/digestive while HD larynx is grouped under respiratory.
    const allowedBilateralReuse = new Set(["eye_l", "knee_l"]);
    const allowedLarynxCartilageSystems = new Set(["skeletal", "digestive"]);
    const issues: string[] = [];

    for (const [sex, manifest] of [
      ["male", maleManifest],
      ["female", femaleManifest],
    ] as const) {
      for (const organ of manifest.organs) {
        const info = resolveOrganInfo(organ, manifest);
        const hd = findHdOrganForSelection(
          {
            organId: info.organId,
            system: info.system,
            curatedSlug: info.curatedSlug,
            displayName: info.displayName,
          },
          sex
        );
        if (!hd) continue;

        if (hd.system !== info.system) {
          const isAllowedLarynx = hd.id === "larynx" && allowedLarynxCartilageSystems.has(info.system);
          if (!isAllowedLarynx) {
            issues.push(`[${sex}] CROSS-SYS: ${info.organId} (${info.system}, slug=${info.curatedSlug}) -> ${hd.id} (${hd.system})`);
          }
        }
        if ((/_l$/.test(info.organId) || /\bleft\b/i.test(info.displayName)) && /_r$/.test(hd.id)) {
          issues.push(`[${sex}] L->R: ${info.organId} -> ${hd.id}`);
        }
        if ((/_r$/.test(info.organId) || /\bright\b/i.test(info.displayName)) && /_l$/.test(hd.id)) {
          if (!allowedBilateralReuse.has(hd.id)) {
            issues.push(`[${sex}] R->L: ${info.organId} -> ${hd.id}`);
          }
        }
        if (hd.sex !== "both" && hd.sex !== sex) {
          issues.push(`[${sex}] SEX-MISMATCH: ${info.organId} -> ${hd.id} (${hd.sex})`);
        }
      }
    }

    expect(issues).toEqual([]);
  });

  it("guards against specific historical false-positives and routes key upgrades accurately", async () => {
    const maleManifest = await loadJsonAsset<AtlasManifest>("/models/male/manifest.json");

    // Retinacula & retinal arteries must NOT hijack to eye_l
    expect(findHdOrganForSelection({ organId: "flexor_retinaculum_of_wrist_l", system: "muscular" }, "male")).toBeUndefined();
    expect(findHdOrganForSelection({ organId: "medial_patellar_retinaculum_r", system: "muscular" }, "male")).toBeUndefined();
    expect(findHdOrganForSelection({ organId: "central_retinal_artery_l", system: "cardiovascular" }, "male")?.id).toBe("blood_vasculature");

    // Laryngeal intrinsic muscles & ligaments must NOT hijack to larynx cartilages
    expect(findHdOrganForSelection({ organId: "posterior_crico_arytenoid_muscle_l", system: "muscular" }, "male")).toBeUndefined();
    expect(findHdOrganForSelection({ organId: "lateral_thyrohyoid_ligament_l", system: "articular" }, "male")).toBeUndefined();
    expect(findHdOrganForSelection({ organId: "thyroid_cartilage", system: "respiratory" }, "male")?.id).toBe("larynx");

    // Brain ventricles & adrenal glands must NOT match heart or kidney
    const latVentricle = maleManifest.organs.find((o) => o.organ_id === "lateral_ventricle_l")!;
    expect(findHdOrganForSelection(resolveOrganInfo(latVentricle, maleManifest), "male")?.id).not.toBe("heart");
    const adrenal = maleManifest.organs.find((o) => o.organ_id === "suprarenal_gland_l")!;
    expect(findHdOrganForSelection(resolveOrganInfo(adrenal, maleManifest), "male")).toBeUndefined();

    // Female left kidney sub-parts must route to kidney_l (never kidney_r)
    expect(findHdOrganForSelection({ organId: "renal_cortex_l", system: "renal", curatedSlug: "kidney" }, "female")?.id).toBe("kidney_l");
    expect(findHdOrganForSelection({ organId: "renal_pyramid_3_l", system: "renal", curatedSlug: "kidney" }, "female")?.id).toBe("kidney_l");
    expect(findHdOrganForSelection({ organId: "renal_pelvis_l", system: "renal", curatedSlug: "kidney" }, "male")?.id).toBe("kidney_l");

    // Sex-specific upgrades respect sex cohort
    expect(hasHdUpgrade("uterus", "uterus", "female")).toBe(true);
    expect(hasHdUpgrade("uterus", "uterus", "male")).toBe(false);
    expect(hasHdUpgrade("prostate", "prostate", "male")).toBe(true);
    expect(hasHdUpgrade("prostate", "prostate", "female")).toBe(false);
    expect(findHdOrganForSelection({ organId: "heart", system: "cardiovascular" }, "male")?.id).toBe("heart");
    expect(findHdOrganForSelection({ organId: "heart", system: "cardiovascular" }, "female")?.id).toBe("heart_female");
  });
});

describe("HD lessonModelLoader classifiers & label formatting", () => {
  it("formats NIH HRA / Allen / Yao / SBU labels cleanly with laterality", () => {
    expect(formatLessonNodeLabel("vh_m_mitral_valve", "VH_M_mitral_valve")).toBe("Mitral Valve (Complete Bicuspid)");
    expect(formatLessonNodeLabel("vh_m_kidney_l", "VH_M_kidney_L")).toBe("Kidney (Left)");
    expect(formatLessonNodeLabel("vh_m_renal_papilla_r_a", "VH_M_renal_papilla_R_a")).toBe("Renal Papilla (Right, A)");
    expect(formatLessonNodeLabel("allen_frontal_pole", "Allen_frontal_pole")).toBe("Frontal Pole");
  });

  it("identifies real snake_case enveloping capsules for automatic Fresnel glass rendering", () => {
    expect(isOuterCapsuleSubStructure("vh_m_kidney_capsule_l", "Kidney Capsule (Left)")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_m_outer_cortex_of_kidney_l", "Outer Cortex Of Kidney (Left)")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_m_liver_capsule", "Liver Capsule")).toBe(true);
    expect(isOuterCapsuleSubStructure("yao_capsule_of_lymph_node", "Capsule Of Lymph Node")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_m_cornea_l", "Cornea (Left)")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_m_sclera_l", "Sclera (Left)")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_m_vitreous_humor_l", "Vitreous Humor (Left)")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_f_fat_l", "Fat (Left)")).toBe(true);
    expect(isOuterCapsuleSubStructure("vh_m_mitral_valve", "Mitral Valve")).toBe(false);
    expect(isOuterCapsuleSubStructure("vh_m_renal_papilla_l_a", "Renal Papilla (Left, A)")).toBe(false);
  });

  it("assigns cross-tissue PBR material keys on real snake_case NIH HRA sub-structures", () => {
    expect(resolveLessonMaterialKey("vh_m_mitral_valve", "cardiovascular", "Mitral Valve")).toBe("cartilage");
    expect(resolveLessonMaterialKey("vh_m_papillary_muscle_of_heart_anterior", "cardiovascular", "Anterior Papillary Muscle")).toBe("muscle");
    expect(resolveLessonMaterialKey("yao_blood_vasculature", "lymphatic", "Blood Vasculature")).toBe("artery");
    expect(resolveLessonMaterialKey("vh_m_schlemms_canal_l", "nervous", "Schlemms Canal (Left)")).toBe("vein");
    expect(resolveLessonMaterialKey("vh_m_optic_choroid_l", "nervous", "Optic Choroid (Left)")).toBe("artery");
    expect(resolveLessonMaterialKey("vh_m_iris_l", "nervous", "Iris (Left)")).toBe("vein");
    expect(resolveLessonMaterialKey("vh_m_retina_l", "nervous", "Retina (Left)")).toBe("nerve");
    expect(resolveLessonMaterialKey("vh_m_femur_condyle", "articular", "Femur Condyle")).toBe("bone");
    expect(resolveLessonMaterialKey("vh_m_renal_pyramid_l_a", "renal", "Renal Pyramid (Left, A)")).toBe("heart");
    expect(resolveLessonMaterialKey("vh_f_main_lactiferous_sinuses_l", "integumentary", "Main Lactiferous Sinuses (Left)")).toBe("urinary");
    expect(resolveLessonMaterialKey("allen_caudate_l", "nervous", "Caudate (Left)")).toBe("spinalCord");
    expect(resolveLessonMaterialKey("vh_f_fat_l", "integumentary", "Fat (Left)")).toBe("skin");
  });
});

describe("Procedural world-space tissue shaders & Light/Dark contrast", () => {
  it("attaches unique UV-free tissue shader programs to all 25 opaque base materials", () => {
    const pool = createMaterialPool();
    try {
      const opaqueKeys = [
        "bone", "tooth", "cartilage", "ligament", "muscle", "tendon", "bursa",
        "heart", "artery", "vein", "brain", "spinalCord", "meninges", "nerve",
        "lung", "airway", "liver", "gallbladder", "digestive", "kidney",
        "urinary", "reproductive", "endocrine", "spleen", "lymph",
      ] as const;

      const cacheKeys = new Set<string>();
      for (const key of opaqueKeys) {
        const mat = pool[key];
        expect(mat.userData.tissueProfile, `Missing tissueProfile on ${key}`).toBeTruthy();
        const ck = mat.customProgramCacheKey();
        expect(ck.startsWith("anat_tissue_v3_"), `Unexpected cacheKey on ${key}: ${ck}`).toBe(true);
        expect(cacheKeys.has(ck), `Duplicate cacheKey on ${key}: ${ck}`).toBe(false);
        cacheKeys.add(ck);
      }

      // Cloned highlight material preserves world-space shader & program key
      const cache = new Map<string, THREE.Material>();
      const sel = getSelectionHighlightMaterial(pool.vein, cache, [], false, false);
      expect(sel.userData.tissueProfile).toBe("vascular");
      expect(sel.customProgramCacheKey()).toBe(pool.vein.customProgramCacheKey());

      const manualClone = pool.artery.clone();
      preserveWorldSpaceDetail(pool.artery, manualClone);
      expect(manualClone.customProgramCacheKey()).toBe(pool.artery.customProgramCacheKey());

      // Study glass shell uses Fresnel shader with unique cache key
      const glassLight = getStudyRoleMaterial(pool.heart, "context", false, cache, []);
      const glassDark = getStudyRoleMaterial(pool.heart, "context", true, cache, []);
      expect(glassLight.transparent).toBe(true);
      expect(glassLight.depthWrite).toBe(false);
      expect(glassLight.customProgramCacheKey()).toContain("anat_fresnel_v2_");
      expect(glassDark.customProgramCacheKey()).not.toBe(glassLight.customProgramCacheKey());

      // Classifier upgrades for valve leaflets & fine veins
      expect(resolveTissueMaterialKey("cardiovascular", undefined, "Anterior leaflet of mitral valve")).toBe("heart");
      expect(resolveTissueMaterialKey("cardiovascular", undefined, "Canal of Schlemm")).toBe("vein");
      expect(resolveTissueMaterialKey("cardiovascular", undefined, "Cephalic vein")).toBe("vein");
      expect(resolveTissueMaterialKey("cardiovascular", undefined, "Coronary artery")).toBe("artery");
      cache.forEach((m) => m.dispose());
    } finally {
      pool.dispose();
    }
  });

  it("maintains crisp Light & Dark mode WCAG contrast across semantic study roles and vivid vascular hues", () => {
    const relLum = (hex: string) => {
      const c = new THREE.Color(hex);
      return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    };
    const ratio = (a: string, b: string) => {
      const l1 = relLum(a);
      const l2 = relLum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const roles = ["primary", "artery", "vein", "nerve", "valve", "territory", "lesion"] as const;
    for (const role of roles) {
      expect(ratio(getStudyRoleHex(role, false), "#eef1f5"), `Light contrast for ${role}`).toBeGreaterThanOrEqual(4.0);
      expect(ratio(getStudyRoleHex(role, true), "#141b25"), `Dark contrast for ${role}`).toBeGreaterThanOrEqual(4.5);
    }

    const pool = createMaterialPool();
    try {
      const arteryHex = `#${pool.artery.color.getHexString()}`;
      const veinHex = `#${pool.vein.color.getHexString()}`;
      expect(ratio(arteryHex, "#eef1f5")).toBeGreaterThanOrEqual(4.0);
      expect(ratio(arteryHex, "#141b25")).toBeGreaterThanOrEqual(3.0);
      expect(ratio(veinHex, "#eef1f5")).toBeGreaterThanOrEqual(4.0);
      expect(ratio(veinHex, "#141b25")).toBeGreaterThanOrEqual(3.2);
    } finally {
      pool.dispose();
    }
  });

  it("provides color-graded Auto-Spotlight highlight and barely-visible ghost materials in both Light and Dark mode", () => {
    const relLum = (hex: string) => {
      const c = new THREE.Color(hex);
      return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    };
    const ratio = (a: string, b: string) => {
      const l1 = relLum(a);
      const l2 = relLum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const families = ["default", "nerve", "vein"] as const;
    const pool = createMaterialPool();
    const cache = new Map<string, THREE.Material>();
    try {
      for (const fam of families) {
        const light = getSpotlightGrade(false, fam);
        const dark = getSpotlightGrade(true, fam);
        expect(ratio(light.color, "#eef1f5"), `Light spotlight contrast for ${fam}`).toBeGreaterThanOrEqual(3.5);
        expect(ratio(dark.color, "#141b25"), `Dark spotlight contrast for ${fam}`).toBeGreaterThanOrEqual(7.0);

        const lightMat = getSpotlightHighlightMaterial(pool.bone, false, fam, cache, []);
        const darkMat = getSpotlightHighlightMaterial(pool.bone, true, fam, cache, []);
        expect(lightMat.transparent).toBe(false);
        expect(lightMat.depthWrite).toBe(true);
        expect(lightMat.emissiveIntensity).toBeGreaterThanOrEqual(0.85);
        expect(darkMat.emissiveIntensity).toBeGreaterThanOrEqual(1.2);
        expect(lightMat.customProgramCacheKey()).not.toBe(darkMat.customProgramCacheKey());
      }

      const softGhostLight = getSpotlightGhostMaterial(false, false, cache, []);
      const boneGhostLight = getSpotlightGhostMaterial(false, true, cache, []);
      const softGhostDark = getSpotlightGhostMaterial(true, false, cache, []);
      const boneGhostDark = getSpotlightGhostMaterial(true, true, cache, []);
      for (const g of [softGhostLight, boneGhostLight, softGhostDark, boneGhostDark]) {
        expect(g.transparent).toBe(true);
        expect(g.depthWrite).toBe(false);
        expect(g.opacity).toBeLessThanOrEqual(0.1);
      }
      expect(boneGhostLight.opacity).toBeGreaterThan(softGhostLight.opacity);
      expect(boneGhostDark.opacity).toBeGreaterThan(softGhostDark.opacity);
      cache.forEach((m) => m.dispose());
    } finally {
      pool.dispose();
    }
  });
});

describe("hdDeepDiveState store actions", () => {
  afterEach(() => {
    hdDeepDiveActions.reset();
  });

  it("syncs active HD entry, toggles sub-part visibility, shell glass, and render mode cleanly", () => {
    const kidney = HD_ORGAN_MAP.kidney_l;
    hdDeepDiveActions.syncActiveEntry(kidney);
    expect(getHdDeepDiveSnapshot().activeEntry?.id).toBe("kidney_l");
    expect(getHdDeepDiveSnapshot().renderMode).toBe("hd");
    expect(getHdDeepDiveSnapshot().translucentShells).toBe(true);

    hdDeepDiveActions.setParts([
      { organId: "vh_m_kidney_capsule_l", displayName: "Kidney Capsule (Left)", baseMaterialKey: "fascia", isOuterShell: true },
      { organId: "vh_m_renal_papilla_l_a", displayName: "Renal Papilla (Left, A)", baseMaterialKey: "heart", isOuterShell: false },
    ]);
    hdDeepDiveActions.setFocusedPart("vh_m_renal_papilla_l_a");
    hdDeepDiveActions.togglePartVisibility("vh_m_renal_papilla_l_a");
    expect(getHdDeepDiveSnapshot().hiddenPartIds).toEqual(["vh_m_renal_papilla_l_a"]);
    expect(getHdDeepDiveSnapshot().focusedPartId).toBeNull();

    hdDeepDiveActions.showAllParts();
    expect(getHdDeepDiveSnapshot().hiddenPartIds).toEqual([]);

    hdDeepDiveActions.toggleTranslucentShells();
    expect(getHdDeepDiveSnapshot().translucentShells).toBe(false);

    hdDeepDiveActions.setRenderMode("atlas");
    expect(getHdDeepDiveSnapshot().renderMode).toBe("atlas");
  });
});
