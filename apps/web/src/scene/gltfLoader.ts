import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import type { Laterality, ManifestOrgan, SexModel, SystemSlug } from "../data/types";
import { inferLaterality } from "../data/enrichment";
import { buildMeshBvh, disposeMeshBvh, scheduleIdleBvhBuild } from "./bvhPicking";
import {
  getSystemBundleSources,
  isExcludedFromFemaleShared,
  type BundleSourceRole,
} from "./femaleComposite";
import { resolveTissueMaterialKey, type MaterialKey, type MaterialPool } from "./materials";
import { createFallbackManifestOrgan, formatFallbackOrganName } from "./touchPicking";

export interface AnatomyMeshRecord {
  organId: string;
  displayName: string;
  latinName: string;
  system: SystemSlug;
  laterality: Laterality;
  path: string[];
  vesselKind?: "artery" | "vein" | "heart";
  baseMaterialKey: MaterialKey;
  meshes: THREE.Mesh[];
  centroid: THREE.Vector3;
  bbox: THREE.Box3;
  manifestOrgan?: ManifestOrgan;
  meshExtras?: Record<string, unknown>;
}

export interface LoadedSystemGroup {
  sex: SexModel;
  system: SystemSlug;
  group: THREE.Group;
  records: Map<string, AnatomyMeshRecord>;
  dispose: () => void;
}

export interface FlattenOptions {
  scale?: number;
  offset?: [number, number, number];
  sourceRole?: BundleSourceRole;
  buildBvhImmediately?: boolean;
  existingIds?: Set<string>;
}

let sharedLoader: GLTFLoader | null = null;

export function getGltfLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath("/decoders/draco/");
  draco.setDecoderConfig({ type: "wasm" });
  loader.setDRACOLoader(draco);
  sharedLoader = loader;
  return loader;
}

export function normalizeNodeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function stripPrimitiveSuffix(name: string): string {
  return name.replace(/(_\d+|\.\d+)$/, "");
}

function inferVesselKind(system: SystemSlug, matKey: MaterialKey): "artery" | "vein" | "heart" | undefined {
  if (system !== "cardiovascular") return undefined;
  if (matKey === "heart") return "heart";
  if (matKey === "vein") return "vein";
  return "artery";
}

const NERVOUS_KEEP_RE =
  /\b(nerve|nerves|plexus|ganglion|ganglia|cord|branch|ramus|root|tract|nucleus|sulcus|gyrus|brain|cerebr|cerebell|pons|medulla|midbrain|thalam|hypo|ventric|mening|dura|pia|arachnoid|optic|retina|cochlea|vestib|olfact)\b/i;

const NERVOUS_DROP_WORDS =
  "muscle|muscles|tendon|tendons|aponeurosis|bursa|bursae|retinaculum|sheath|linea alba|fascia|ligament|iliotibial tract|common tendinous ring|pectoralis|deltoid|sartorius|biceps|triceps|quadriceps|rectus|gluteus|orbicularis|gastrocnemius|soleus|tibialis|fibularis|masseter|temporalis|frontalis|platysma|bucinator|buccinator|trapezius|latissimus|sternocleido|brachioradialis|pronator|supinator|flexor|extensor|adductor|abductor|opponens|gracilis|popliteus|plantaris|piriformis|gemellus|obturator|pectineus|iliacus|psoas|coracobrach|anconeus|rhomboid|levator|serratus|splenius|spinalis|longissim|iliocost|multifid|rotator|diaphragm|pyramidalis|risorius|mentalis|nasalis|procerus|corrugator|zygomatic|depressor|lumbrical|interosse|scalen|omohyoid|sternohyoid|sternothyroid|thyrohyoid|mylohyoid|geniohyoid|stylohyoid|digastric|hyogloss|geniogloss|pterygoid|intercostal|semimembranosus|semitendinosus|vastus|subscapularis|supraspinatus|infraspinatus|teres|coccygeus|iliococcygeus|pubococcygeus|cricoarytenoid|cricothyroid|thyroarytenoid|interspinales|intertransversarii|obliquus";

// Allow optional dot-deleted Three.js laterality suffixes (e.g. "muscle.r" -> "muscler",
// "gastrocnemius.l" -> "gastrocnemiusl", "masseter.r" -> "masseterr").
const NERVOUS_DROP_RE = new RegExp(`\\b(${NERVOUS_DROP_WORDS})(?:ol|or|el|er|l|r)?\\b`, "i");

/**
 * Upstream Z-Anatomy nervous_male.glb bundles ~280 muscle/tendon/ligament shells
 * alongside the 580 true CNS/PNS/sensory structures. Filtering them out prevents
 * a solid yellow muscular shell from burying the actual nerves, brain, and spinal cord.
 */
export function isMisbundledNervousMesh(system: SystemSlug, rawName: string): boolean {
  if (system !== "nervous") return false;
  const normalized = rawName.replace(/[_.()]+/g, " ").replace(/\s+/g, " ").trim();
  if (NERVOUS_KEEP_RE.test(normalized)) return false;
  return NERVOUS_DROP_RE.test(normalized);
}

/**
 * Verifies a geometry has valid finite non-zero vertex normals; recomputes smooth
 * vertex normals if the attribute is missing or contains degenerate/NaN entries.
 */
export function ensureValidVertexNormals(geometry: THREE.BufferGeometry): void {
  const normalAttr = geometry.getAttribute("normal");
  const posAttr = geometry.getAttribute("position");
  if (!posAttr || posAttr.count === 0) return;

  if (!normalAttr || normalAttr.count !== posAttr.count) {
    geometry.computeVertexNormals();
    return;
  }

  // Spot-check up to 24 evenly spaced vertices for zero-length or NaN normals
  const stride = Math.max(1, Math.floor(normalAttr.count / 24));
  for (let i = 0; i < normalAttr.count; i += stride) {
    const nx = normalAttr.getX(i);
    const ny = normalAttr.getY(i);
    const nz = normalAttr.getZ(i);
    const lenSq = nx * nx + ny * ny + nz * nz;
    if (!Number.isFinite(lenSq) || lenSq < 1e-6) {
      geometry.computeVertexNormals();
      return;
    }
  }
}

/**
 * Flattens a parsed glTF scene into a single flat THREE.Group while preserving
 * exact world transforms (plus optional composite registration scale/offset)
 * and grouping multi-primitive splits under one selectable AnatomyMeshRecord.
 */
export function flattenGltfScene(
  root: THREE.Object3D,
  system: SystemSlug,
  manifestOrgans: ManifestOrgan[],
  materials?: MaterialPool,
  options: FlattenOptions = {}
): { group: THREE.Group; records: Map<string, AnatomyMeshRecord>; pendingBvhMeshes: THREE.Mesh[] } {
  const {
    scale = 1,
    offset = [0, 0, 0],
    sourceRole = "male-native",
    buildBvhImmediately = true,
    existingIds,
  } = options;

  root.updateMatrixWorld(true);

  const byExactNode = new Map<string, ManifestOrgan>();
  const byNormalized = new Map<string, ManifestOrgan>();
  for (const org of manifestOrgans) {
    byExactNode.set(org.node, org);
    byNormalized.set(normalizeNodeKey(org.node), org);
    byNormalized.set(normalizeNodeKey(org.organ_id), org);
    byNormalized.set(normalizeNodeKey(org.name_en), org);
  }

  const lookupOrgan = (mesh: THREE.Mesh): ManifestOrgan | undefined => {
    const candidates: string[] = [];
    if (typeof mesh.userData?.za_name === "string") candidates.push(mesh.userData.za_name);
    if (typeof mesh.userData?.name === "string") candidates.push(mesh.userData.name);
    if (mesh.name) candidates.push(mesh.name);
    if (mesh.parent && mesh.parent !== root && mesh.parent.name) candidates.push(mesh.parent.name);

    for (const c of candidates) {
      const exact = byExactNode.get(c);
      if (exact) return exact;
      const norm = byNormalized.get(normalizeNodeKey(c));
      if (norm) return norm;
      const stripped = stripPrimitiveSuffix(c);
      const normStripped = byNormalized.get(normalizeNodeKey(stripped));
      if (normStripped) return normStripped;
    }
    return undefined;
  };

  const group = new THREE.Group();
  group.name = `system_${system}_${sourceRole}`;
  const records = new Map<string, AnatomyMeshRecord>();
  const pendingBvhMeshes: THREE.Mesh[] = [];

  const leafMeshes: { mesh: THREE.Mesh; worldMat: THREE.Matrix4; organ?: ManifestOrgan; parentExtras?: Record<string, unknown> }[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry?.attributes?.position) {
      const worldMat = obj.matrixWorld.clone();
      const organ = lookupOrgan(obj);
      const parentExtras = obj.parent && obj.parent !== root ? obj.parent.userData : undefined;
      leafMeshes.push({ mesh: obj, worldMat, organ, parentExtras });
    }
  });

  const posVec = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scaleVec = new THREE.Vector3();
  const offsetVec = new THREE.Vector3(offset[0], offset[1], offset[2]);

  for (const item of leafMeshes) {
    const { mesh, worldMat, organ, parentExtras } = item;
    const rawName = organ?.name_en || mesh.name || "Unnamed structure";
    if (!organ && /^\?+$/.test(rawName.trim())) continue;

    const organId = organ?.organ_id || normalizeNodeKey(stripPrimitiveSuffix(rawName)) || `mesh_${mesh.id}`;
    const resolvedSystem = organ?.system ?? system;
    const displayName = organ?.name_en || formatFallbackOrganName(rawName);
    const resolvedOrgan =
      organ ?? createFallbackManifestOrgan(organId, displayName, resolvedSystem, mesh.name || rawName);

    // Skip mis-bundled muscle/tendon shells inside Z-Anatomy nervous_male.glb
    if (isMisbundledNervousMesh(system, `${rawName} ${mesh.name || ""}`)) {
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material?.dispose();
      continue;
    }

    // Skip male pelvis/spine/sex-specific structures when composing Option-B Female shared bundles
    if (
      sourceRole === "female-shared" &&
      (isExcludedFromFemaleShared(system, organ ?? { organ_id: organId, name_en: rawName, node: mesh.name, path: [] }) ||
        existingIds?.has(organId))
    ) {
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material?.dispose();
      continue;
    }

    if (mesh.parent) mesh.parent.remove(mesh);
    worldMat.decompose(posVec, quat, scaleVec);
    if (scale !== 1) {
      posVec.multiplyScalar(scale);
      scaleVec.multiplyScalar(scale);
    }
    if (offsetVec.lengthSq() > 0) {
      posVec.add(offsetVec);
    }
    mesh.position.copy(posVec);
    mesh.quaternion.copy(quat);
    mesh.scale.copy(scaleVec);
    mesh.updateMatrix();
    mesh.updateMatrixWorld(true);

    ensureValidVertexNormals(mesh.geometry);

    if (buildBvhImmediately) {
      buildMeshBvh(mesh);
    } else {
      pendingBvhMeshes.push(mesh);
    }

    const matKey = resolveTissueMaterialKey(resolvedSystem, resolvedOrgan, displayName);
    const vesselKind = inferVesselKind(resolvedSystem, matKey);

    if (materials) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else if (mesh.material) mesh.material.dispose();
      mesh.material = materials[matKey];
    }

    // Fine tubular structures (hair-thin veins, arteries, peripheral nerves, lymphatics)
    // skip self-shadow casting so they never suffer blocky shadow acne while still
    // receiving clean studio shading, clearcoat specular, and Fresnel rim highlights.
    const isFineTubular = matKey === "vein" || matKey === "artery" || matKey === "nerve" || matKey === "lymph";
    const isTranslucentEnvelope =
      system === "integumentary" || system === "regional" || matKey === "fascia" || matKey === "pleura";
    mesh.castShadow = !isTranslucentEnvelope && !isFineTubular;
    mesh.receiveShadow = !isTranslucentEnvelope;

    const mergedExtras = { ...(parentExtras || {}), ...(mesh.userData || {}) };
    mesh.userData = {
      ...mergedExtras,
      organId,
      system: resolvedSystem,
      displayName,
      vesselKind,
      sourceRole,
    };

    group.add(mesh);

    const existing = records.get(organId);
    const meshBox = new THREE.Box3().setFromObject(mesh);
    if (existing) {
      existing.meshes.push(mesh);
      existing.bbox.union(meshBox);
      existing.bbox.getCenter(existing.centroid);
    } else {
      const centroid = new THREE.Vector3();
      meshBox.getCenter(centroid);
      records.set(organId, {
        organId,
        displayName,
        latinName: (resolvedOrgan.ta2_latin || "").replace(/^\(|\)$/g, "").trim(),
        system: resolvedSystem,
        laterality: inferLaterality(organId, displayName),
        path: resolvedOrgan.path ?? [],
        vesselKind,
        baseMaterialKey: matKey,
        meshes: [mesh],
        centroid,
        bbox: meshBox,
        manifestOrgan: resolvedOrgan,
        meshExtras: mergedExtras,
      });
    }
  }

  return { group, records, pendingBvhMeshes };
}

export async function loadSystemBundle(
  sex: SexModel,
  system: SystemSlug,
  manifestOrgans: ManifestOrgan[],
  materials: MaterialPool,
  onProgress?: (loaded: number, total: number) => void
): Promise<LoadedSystemGroup> {
  const loader = getGltfLoader();
  const sources = getSystemBundleSources(sex, system);
  const sysOrgans = manifestOrgans.filter((o) => o.system === system);

  const combinedGroup = new THREE.Group();
  combinedGroup.name = `system_${sex}_${system}`;
  const combinedRecords = new Map<string, AnatomyMeshRecord>();
  const allPendingBvh: THREE.Mesh[] = [];
  const seenIds = new Set<string>();

  const perSourceProgress = sources.map(() => ({ loaded: 0, total: 1 }));
  const emitProgress = () => {
    if (!onProgress) return;
    const loaded = perSourceProgress.reduce((s, p) => s + p.loaded, 0);
    const total = perSourceProgress.reduce((s, p) => s + p.total, 0);
    if (total > 0) onProgress(loaded, total);
  };

  // Load each bundle source cleanly (keeping CC BY 4.0 and CC BY-SA 4.0 separate on disk)
  const loadedGltfs = await Promise.all(
    sources.map(
      (src, idx) =>
        new Promise<{ src: typeof src; scene: THREE.Group }>((resolve, reject) => {
          loader.load(
            src.url,
            (res) => resolve({ src, scene: res.scene }),
            (evt) => {
              if (evt.total > 0) {
                perSourceProgress[idx] = { loaded: evt.loaded, total: evt.total };
                emitProgress();
              }
            },
            (err) => reject(err)
          );
        })
    )
  );

  // Process authentic female-hra sources FIRST so seenIds blocks any overlapping shared mesh
  for (const { src, scene } of loadedGltfs) {
    const roleOrgans =
      src.sourceRole === "female-hra"
        ? sysOrgans.filter((o) => !o.sourceRole || o.sourceRole === "female-hra")
        : src.sourceRole === "female-shared"
          ? sysOrgans.filter((o) => !o.sourceRole || o.sourceRole === "female-shared")
          : sysOrgans;

    const { group, records, pendingBvhMeshes } = flattenGltfScene(scene, system, roleOrgans, materials, {
      scale: src.scale,
      offset: src.offset,
      sourceRole: src.sourceRole,
      buildBvhImmediately: false,
      existingIds: seenIds,
    });

    combinedGroup.add(group);
    records.forEach((rec, id) => {
      seenIds.add(id);
      combinedRecords.set(id, rec);
    });
    allPendingBvh.push(...pendingBvhMeshes);
  }

  // Build BVH trees incrementally across idle slices so toggling Muscular never freezes UI
  const cancelBvh = scheduleIdleBvhBuild(allPendingBvh, 5);

  return {
    sex,
    system,
    group: combinedGroup,
    records: combinedRecords,
    dispose: () => {
      cancelBvh();
      combinedRecords.forEach((rec) => {
        rec.meshes.forEach((m) => {
          disposeMeshBvh(m);
          m.geometry?.dispose();
        });
      });
    },
  };
}
