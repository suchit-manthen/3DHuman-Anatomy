import * as THREE from "three";
import type { HdOrganEntry } from "../data/hdOrgans";
import type { SystemSlug } from "../data/types";
import { buildMeshBvh, disposeMeshBvh } from "./bvhPicking";
import {
  ensureValidVertexNormals,
  getGltfLoader,
  normalizeNodeKey,
  type AnatomyMeshRecord,
} from "./gltfLoader";
import { resolveTissueMaterialKey, type MaterialKey, type MaterialPool } from "./materials";

export interface LoadedLessonModel {
  url: string;
  group: THREE.Group;
  records: Map<string, AnatomyMeshRecord>;
  bounds: THREE.Box3;
  outerShellIds: Set<string>;
  dispose: () => void;
}

export interface StandaloneLoadOptions {
  pathLabel?: string;
  /**
   * When true (Deep Dive HD Specimen mode), ultra-small organs such as a 2.5cm
   * lymph node or 4.3cm eye are scaled comfortably to ~0.22m studio inspection
   * size while larger organs keep natural proportions. Lesson mode keeps raw
   * millimeter scale so 3D anatomical overlays align 1:1.
   */
  isHdDeepDive?: boolean;
}

const NICE_NAME_OVERRIDES: Record<string, string> = {
  vh_m_mitral_valve: "Mitral Valve (Complete Bicuspid)",
  vh_m_tricuspid_valve: "Tricuspid Valve (Complete 3-Cusp)",
  vh_m_aortic_valve: "Aortic Semilunar Valve",
  vh_m_pulmonary_valve: "Pulmonary Semilunar Valve",
  vh_m_interventricular_septum: "Interventricular Septum",
  vh_m_heart_left_ventricle: "Left Ventricle (HD)",
  vh_m_heart_right_ventricle: "Right Ventricle (HD)",
  vh_m_left_cardiac_atrium: "Left Atrium (HD)",
  vh_m_right_cardiac_atrium: "Right Atrium (HD)",
  vh_m_papillary_muscle_of_heart_anterior: "Anterior Papillary Muscle (RV)",
  vh_m_papillary_muscle_of_heart_posterior: "Posterior Papillary Muscle (RV)",
  vh_m_papillary_muscle_of_heart_medial: "Septal (Medial) Papillary Muscle (RV)",
  vh_m_papillary_muscle_of_heart_anterolateral: "Anterolateral Papillary Muscle (LV)",
  vh_m_papillary_muscle_of_heart_posteromedial: "Posteromedial Papillary Muscle (LV)",
  vh_f_mitral_valve: "Mitral Valve (Complete Bicuspid)",
  vh_f_tricuspid_valve: "Tricuspid Valve (Complete 3-Cusp)",
  vh_f_aortic_valve: "Aortic Semilunar Valve",
  vh_f_pulmonary_valve: "Pulmonary Semilunar Valve",
  vh_f_interventricular_septum: "Interventricular Septum",
  vh_f_left_ventricle: "Left Ventricle (HD)",
  vh_f_right_ventricle: "Right Ventricle (HD)",
  vh_f_left_cardiac_atrium: "Left Atrium (HD)",
  vh_f_right_cardiac_atrium: "Right Atrium (HD)",
};

/**
 * Formats NIH HRA / Allen Brain / Yao Lab / Stony Brook node names into clean
 * clinical English labels (stripping source prefixes and normalizing laterality).
 */
export function formatLessonNodeLabel(id: string, rawName: string): string {
  if (NICE_NAME_OVERRIDES[id]) return NICE_NAME_OVERRIDES[id];
  let cleaned = rawName
    .replace(/^(VH_[MF]|Allen|Yao|SBU|NIH)_/i, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Convert trailing anatomical laterality tokens (e.g. "Kidney L" -> "Kidney (Left)")
  cleaned = cleaned
    .replace(/\bL$/i, "(Left)")
    .replace(/\bR$/i, "(Right)")
    .replace(/\bL ([a-j])$/i, "(Left, $1)")
    .replace(/\bR ([a-j])$/i, "(Right, $1)");

  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase()).trim();
}

function normalizeMatchText(id: string, label: string): string {
  return `${id} ${label}`.toLowerCase().replace(/_/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Detects enveloping capsules / translucent outer shells inside multi-part HD
 * reference organs so Deep Dive Studio can render them as anatomical glass and
 * immediately expose internal papillae, vasculature, ducts, and nuclei.
 */
export function isOuterCapsuleSubStructure(id: string, label: string): boolean {
  const hay = normalizeMatchText(id, label);
  return /\b(kidney capsule|outer cortex of kidney|liver capsule|capsule of lymph node|vitreous humor|aqueous humor|cornea|sclera|bulbar conjunctiva|palpebral conjunctiva|adipose|vh f fat|fat l|fat r)\b/.test(
    hay
  );
}

/**
 * Multi-tissue PBR material resolver for standalone NIH HRA multi-part GLBs.
 * Ensures internal sub-structures (valves, papillary muscles, renal papillae,
 * blood vasculature inside lymph nodes, retinal/ophthalmic vessels, menisci,
 * entheses, lactiferous ducts, and subcortical brain nuclei) render with rich
 * biological tissue differentiation instead of monochrome color.
 */
export function resolveLessonMaterialKey(id: string, system: SystemSlug, label: string): MaterialKey {
  const hay = normalizeMatchText(id, label);

  // Explicit vascular overrides inside any organ (e.g. lymph node vasculature, ophthalmic/retinal vessels, choroid, Schlemm's canal)
  if (
    (/\b(vein|vena|venous|sinus|venule|cava|portal)\b/.test(hay) &&
      !/\b(lactiferous sinus|lactiferous sinuses|paranasal|prostatic)\b/.test(hay)) ||
    /\bschlemms?\b/.test(hay)
  ) {
    return "vein";
  }
  if (/\b(artery|arterial|aorta|ophthalmic artery|opthalmic artery|ciliary artery|blood vasculature|choroid)\b/.test(hay)) {
    return "artery";
  }

  // Heart valves & papillary apparatus
  if (/\b(valve|leaflet|cusp)\b/.test(hay) && !/\bileocecal\b/.test(hay)) return "cartilage";
  if (/\b(papillary muscle|ciliary body|ciliary muscle|smooth muscle|fibromuscular)\b/.test(hay)) return "muscle";
  if (/\b(interventricular septum|cardiac atrium|left ventricle|right ventricle)\b/.test(hay)) return "heart";

  // Eye multi-part structures
  if (/\b(retina|fovea|macula)\b/.test(hay)) return "nerve";
  if (/\b(optic disc|optic nerve)\b/.test(hay)) return "spinalCord";
  if (/\biris\b/.test(hay)) return "vein";
  if (/\b(cornea|vitreous|aqueous|conjunctiva)\b/.test(hay)) return "pleura";
  if (/\b(sclera|corneo scleral|lens|trabecular)\b/.test(hay)) return "cartilage";

  // Knee / pelvic / articular bone & cartilage overrides
  if (/\b(femur|fibula|tibia|patella|condyle|epicondyl\w*|intercondylar|sacrum|coccyx|ilium|ischium|pubis)\b/.test(hay)) {
    return "bone";
  }
  if (/\b(menisc\w*|articular cartilage|perichond\w*|thyroid cartilage|cricoid|arytenoid|corniculate|epiglott\w*|tracheal cartilage|bronchial cartilage)\b/.test(hay)) {
    return "cartilage";
  }
  if (/\b(enthesis|ligament|suspensory)\b/.test(hay)) return "ligament";

  // Kidney internal differentiation: deeper medullary papillae/pyramids vs outer cortex vs urinary hilum
  if (/\b(renal papilla|renal pyramid|medulla of kidney)\b/.test(hay)) return "heart";
  if (/\b(hilum of kidney|ureter|trigone|bladder)\b/.test(hay)) return "urinary";
  if (/\b(kidney capsule|liver capsule|capsule of lymph node)\b/.test(hay)) return "fascia";

  // Respiratory airway & hila
  if (/\b(hilum|bronch\w*|trachea|carina|larynx)\b/.test(hay) && system === "respiratory") return "airway";

  // Lymphoid / tonsil / salivary / oral cavity multi-part differentiation
  if (/\b(tonsil|follicle|follicles|paracortex|afferent lymphatic|efferent lymph)\b/.test(hay)) return "lymph";
  if (/\bmedulla of lymph node\b/.test(hay)) return "endocrine";
  if (/\b(parotid|submandibular|sublingual|salivary)\b/.test(hay)) return "endocrine";
  if (/\b(tongue|geniogloss\w*|hyogloss\w*|palatogloss\w*)\b/.test(hay)) return "muscle";
  if (/\b(tooth|teeth|incisor|canine|premolar|molar)\b/.test(hay)) return "tooth";
  if (/\b(gingiva|frenul\w*|buccal mucosa)\b/.test(hay)) return "reproductive";
  if (/\b(lactiferous duct|lactiferous ducts|lactiferous sinus|lactiferous sinuses|prostate duct|ejaculatory duct|vas deferens|seminal vesicle)\b/.test(hay)) {
    return "urinary";
  }
  if (/\b(prostatic utricle|seminal colliculus)\b/.test(hay)) return "endocrine";
  if (/\bfat\b/.test(hay)) return "skin";
  if (/\b(mammary lobe|mammary lobes|areola|nipple)\b/.test(hay)) return "reproductive";

  // Deep subcortical brain nuclei contrast subtly against outer cerebral cortex
  if (
    system === "nervous" &&
    /\b(caudate|putamen|globus pallidus|accumbens|amygdala|hippocamp\w*|thalam\w*|claustrum|olfactory)\b/.test(hay)
  ) {
    return "spinalCord";
  }

  return resolveTissueMaterialKey(system, undefined, hay);
}

function inferHdVesselKind(matKey: MaterialKey, system: SystemSlug): "artery" | "vein" | "heart" | undefined {
  if (matKey === "vein") return "vein";
  if (matKey === "artery") return "artery";
  if (matKey === "heart" || system === "cardiovascular") return "heart";
  return undefined;
}

/**
 * Loads a dedicated high-resolution standalone lesson or Deep Dive HD GLB
 * (e.g. NIH HRA v1.1–v1.4 CC BY 4.0 reference organs) with Draco decoding,
 * centers it cleanly at comfortable viewing height (y = 1.0), validates smooth
 * vertex normals, and computes per-structure BVH & bounding boxes for
 * pixel-locked zoom, picking, hover labels, and pins.
 */
export async function loadStandaloneLessonModel(
  url: string,
  system: SystemSlug,
  materials: MaterialPool,
  onProgress?: (pct: number) => void,
  options: StandaloneLoadOptions = {}
): Promise<LoadedLessonModel> {
  const { pathLabel = "HD Standalone Organ", isHdDeepDive = false } = options;
  const loader = getGltfLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.load(
      url,
      (res) => resolve(res),
      (evt) => {
        if (onProgress && evt.total > 0) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
      (err) => reject(err)
    );
  });

  gltf.scene.updateMatrixWorld(true);

  // Measure raw model bounds so we center cleanly inside DEFAULT_PAN_BOUNDS (y ≈ 1.0)
  const rawBounds = new THREE.Box3().setFromObject(gltf.scene);
  const rawCenter = new THREE.Vector3();
  const rawSize = new THREE.Vector3();
  rawBounds.getCenter(rawCenter);
  rawBounds.getSize(rawSize);
  const rawDiag = rawSize.length();

  // In Deep Dive HD mode, gently normalize ultra-small specimens (e.g. 2.5cm lymph node,
  // 4.3cm eye) up to ~0.22m and tall specimens (>0.65m) down to 0.54m so studio lighting,
  // N8AO, and turntable framing feel flagship across every single organ.
  let scaleFactor = 1;
  if (isHdDeepDive && rawDiag > 1e-4) {
    if (rawDiag < 0.14) scaleFactor = 0.22 / rawDiag;
    else if (rawDiag > 0.65) scaleFactor = 0.54 / rawDiag;
  }

  const root = new THREE.Group();
  root.name = `lesson_model_${url}`;
  const records = new Map<string, AnatomyMeshRecord>();
  const outerShellIds = new Set<string>();
  const ownedMeshes: THREE.Mesh[] = [];
  const totalBounds = new THREE.Box3();

  gltf.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    const rawName = obj.name || obj.parent?.name || "structure";
    const organId = normalizeNodeKey(rawName);
    const displayName = formatLessonNodeLabel(organId, rawName);
    const matKey = resolveLessonMaterialKey(organId, system, displayName);
    const isOuterShell = isOuterCapsuleSubStructure(organId, displayName);
    if (isOuterShell) outerShellIds.add(organId);

    const geom = obj.geometry.clone();
    geom.applyMatrix4(obj.matrixWorld);
    geom.translate(-rawCenter.x, -rawCenter.y, -rawCenter.z);
    if (scaleFactor !== 1) {
      geom.scale(scaleFactor, scaleFactor, scaleFactor);
    }
    geom.translate(0, 1.0, 0);
    ensureValidVertexNormals(geom);
    geom.computeBoundingBox();
    geom.computeBoundingSphere();

    const mesh = new THREE.Mesh(geom, materials[matKey]);
    buildMeshBvh(mesh);
    ownedMeshes.push(mesh);
    mesh.name = organId;

    const isFineTubular = matKey === "vein" || matKey === "artery" || matKey === "nerve" || matKey === "lymph";
    const isTranslucent = matKey === "fascia" || matKey === "pleura" || matKey === "skin" || isOuterShell;
    mesh.castShadow = !isTranslucent && !isFineTubular;
    mesh.receiveShadow = !isTranslucent;

    mesh.userData = {
      organId,
      displayName,
      system,
      isStandaloneLessonMesh: true,
      isOuterShell,
    };
    root.add(mesh);

    const bbox = geom.boundingBox ? geom.boundingBox.clone() : new THREE.Box3().setFromObject(mesh);
    totalBounds.union(bbox);

    const existing = records.get(organId);
    if (existing) {
      existing.meshes.push(mesh);
      existing.bbox.union(bbox);
      existing.bbox.getCenter(existing.centroid);
    } else {
      const centroid = new THREE.Vector3();
      bbox.getCenter(centroid);
      records.set(organId, {
        organId,
        displayName,
        latinName: "",
        system,
        laterality: /\(left/i.test(displayName) ? "left" : /\(right/i.test(displayName) ? "right" : "midline",
        path: [pathLabel],
        vesselKind: inferHdVesselKind(matKey, system),
        baseMaterialKey: matKey,
        meshes: [mesh],
        centroid,
        bbox,
      });
    }
  });

  // Dispose original unflattened source geometries
  gltf.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
    }
  });

  return {
    url,
    group: root,
    records,
    bounds: totalBounds,
    outerShellIds,
    dispose: () => {
      for (const m of ownedMeshes) {
        disposeMeshBvh(m);
        m.geometry.dispose();
      }
      root.clear();
    },
  };
}

/**
 * Convenience loader for Deep Dive Studio NIH HRA HD multi-part reference organs.
 */
export function loadHdOrganModel(
  entry: HdOrganEntry,
  materials: MaterialPool,
  onProgress?: (pct: number) => void
): Promise<LoadedLessonModel> {
  return loadStandaloneLessonModel(entry.url, entry.system, materials, onProgress, {
    pathLabel: entry.title,
    isHdDeepDive: true,
  });
}
