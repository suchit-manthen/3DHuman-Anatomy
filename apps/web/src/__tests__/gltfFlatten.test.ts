import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { flattenGltfScene, isMisbundledNervousMesh, normalizeNodeKey } from "../scene/gltfLoader";
import {
  createMaterialPool,
  getGhostMaterial,
  getProcessHighlightMaterial,
  getSelectionHighlightMaterial,
  resolveTissueMaterialKey,
} from "../scene/materials";
import type { ManifestOrgan } from "../data/types";

describe("GLTF Anatomy Flattening & Node Resolution (Review Focus #1 & #2)", () => {
  it("detaches nested child meshes to system root while preserving exact world transforms", () => {
    const root = new THREE.Group();
    const parent = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    parent.name = "Hip bone.r";
    parent.position.set(1, 2, 3);

    const child = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial());
    child.name = "Sciatic nerve.r";
    child.position.set(0.5, -0.5, 0.25);
    parent.add(child);
    root.add(parent);

    const manifestOrgans: ManifestOrgan[] = [
      { organ_id: "hip_bone_r", ta2_latin: "Os coxae", name_en: "Hip bone (right)", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Hip bone.r", path: ["Pelvis"] },
      { organ_id: "sciatic_nerve_r", ta2_latin: "Nervus ischiadicus", name_en: "Sciatic nerve (right)", system: "nervous", mesh_file: "nervous_male.glb", node: "Sciatic nerve.r", path: ["Lower limb"] },
    ];

    const { group, records } = flattenGltfScene(root, "skeletal", manifestOrgans);
    const hipRec = records.get("hip_bone_r");
    const nerveRec = records.get("sciatic_nerve_r");
    expect(hipRec).toBeDefined();
    expect(nerveRec).toBeDefined();

    // Hiding the parent mesh must NOT hide the flattened child mesh
    hipRec!.meshes[0].visible = false;
    expect(nerveRec!.meshes[0].visible).toBe(true);
    expect(nerveRec!.meshes[0].parent).toBe(group);

    // World position preserved: (1 + 0.5, 2 - 0.5, 3 + 0.25) = (1.5, 1.5, 3.25)
    const worldPos = new THREE.Vector3();
    nerveRec!.meshes[0].getWorldPosition(worldPos);
    expect(worldPos.x).toBeCloseTo(1.5, 4);
    expect(worldPos.y).toBeCloseTo(1.5, 4);
    expect(worldPos.z).toBeCloseTo(3.25, 4);
  });

  it("groups multi-primitive split meshes and matches sanitized Three.js names to manifest entries", () => {
    const root = new THREE.Group();
    const holder = new THREE.Group();
    // Simulate Three.js PropertyBinding.sanitizeNodeName replacing spaces & dots
    holder.name = "Body_of_sternum";
    const prim1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.05), new THREE.MeshStandardMaterial());
    prim1.name = "Body_of_sternum_1";
    const prim2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.05), new THREE.MeshStandardMaterial());
    prim2.name = "Body_of_sternum_2";
    holder.add(prim1, prim2);
    root.add(holder);

    const manifestOrgans: ManifestOrgan[] = [
      { organ_id: "body_of_sternum", ta2_latin: "Corpus sterni", name_en: "Body of sternum", system: "skeletal", mesh_file: "skeletal_male.glb", node: "Body of sternum", path: ["Thoracic skeleton"] },
    ];

    expect(normalizeNodeKey("Body of sternum")).toBe(normalizeNodeKey("Body_of_sternum"));
    const { records } = flattenGltfScene(root, "skeletal", manifestOrgans);
    const sternum = records.get("body_of_sternum");
    expect(sternum).toBeDefined();
    expect(sternum!.meshes.length).toBe(2);
    expect(sternum!.displayName).toBe("Body of sternum");
  });

  it("assigns fallback ManifestOrgan metadata so unmatched muscles remain selectable", () => {
    const root = new THREE.Group();
    const muscle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.05), new THREE.MeshStandardMaterial());
    muscle.name = "(Abdominal part of pectoralis major muscle).l";
    root.add(muscle);

    const { records } = flattenGltfScene(root, "muscular", []);
    const rec = Array.from(records.values())[0];
    expect(rec).toBeDefined();
    expect(rec.displayName).toBe("Abdominal part of pectoralis major muscle (left)");
    expect(rec.manifestOrgan).toBeDefined();
    expect(rec.manifestOrgan!.system).toBe("muscular");
    expect(rec.manifestOrgan!.name_en).toBe("Abdominal part of pectoralis major muscle (left)");
  });
});

describe("Non-Destructive High-Contrast Biological PBR Selection", () => {
  it("applies high-visibility luminous amber-gold highlight while preserving bump texture and distinguishing hover", () => {
    const pool = createMaterialPool();
    const boneMat = pool.bone;
    const selectedMat = getSelectionHighlightMaterial(boneMat, new Map(), [], false);
    const hoverMat = getSelectionHighlightMaterial(boneMat, new Map(), [], true);

    // Underlying bump map must be preserved
    expect(selectedMat.bumpMap).toBe(boneMat.bumpMap);
    // High-contrast warm amber-gold emissive stands out cleanly even on tiny organs
    expect(selectedMat.emissive.r).toBeGreaterThan(0.85);
    expect(selectedMat.emissive.g).toBeGreaterThan(0.45);
    expect(selectedMat.emissive.b).toBeLessThan(0.25);
    expect(selectedMat.emissiveIntensity).toBeGreaterThanOrEqual(0.75);
    expect(selectedMat.emissiveIntensity).toBeGreaterThan(hoverMat.emissiveIntensity);
    pool.dispose();
  });

  it("classifies investing fascia separately from striated muscles and tensor fasciae latae", () => {
    expect(resolveTissueMaterialKey("muscular", undefined, "Fascia lata (right)")).toBe("fascia");
    expect(resolveTissueMaterialKey("muscular", undefined, "Pectoral fascia (left)")).toBe("fascia");
    expect(resolveTissueMaterialKey("muscular", undefined, "Tensor fasciae latae (right)")).toBe("muscle");
    expect(resolveTissueMaterialKey("muscular", undefined, "Pectoralis major muscle (right)")).toBe("muscle");
    expect(resolveTissueMaterialKey("muscular", undefined, "Calcaneal tendon (left)")).toBe("tendon");
  });

  it("produces muted cool-slate X-ray ghost and sculpted restrained Process highlight materials", () => {
    const pool = createMaterialPool();
    const ghost = getGhostMaterial(false, true, new Map(), []);
    expect(ghost.transparent).toBe(true);
    expect(ghost.depthWrite).toBe(false);
    // Cool slate rather than blinding white ivory
    expect(ghost.color.r).toBeLessThan(0.5);
    expect(ghost.opacity).toBeLessThanOrEqual(0.18);

    const proc = getProcessHighlightMaterial(pool.lung, "#4E82A8", new Map(), []);
    expect(proc.emissiveIntensity).toBeLessThanOrEqual(0.35);
    expect(proc.emissiveIntensity).toBeGreaterThan(0.15);
    expect(proc.depthWrite).toBe(true);
    pool.dispose();
  });

  it("highlights nervous structures in complementary cyan instead of yellow-on-yellow and separates spinal cord", () => {
    expect(resolveTissueMaterialKey("nervous", undefined, "Anterior horn of spinal cord")).toBe("spinalCord");
    expect(resolveTissueMaterialKey("nervous", undefined, "Precentral gyrus (left)")).toBe("brain");
    expect(resolveTissueMaterialKey("nervous", undefined, "Dura mater")).toBe("meninges");
    expect(resolveTissueMaterialKey("nervous", undefined, "Sciatic nerve (right)")).toBe("nerve");

    const pool = createMaterialPool();
    const nerveSel = getSelectionHighlightMaterial(pool.nerve, new Map(), [], false, true);
    expect(nerveSel.emissive.b).toBeGreaterThan(nerveSel.emissive.r);
    expect(nerveSel.color.b).toBeGreaterThan(nerveSel.color.r);
    pool.dispose();
  });

  it("filters mis-bundled muscles from nervous_male.glb while keeping real nerves that name muscles", () => {
    expect(isMisbundledNervousMesh("nervous", "(Abdominal part of pectoralis major muscle).l")).toBe(true);
    expect(isMisbundledNervousMesh("nervous", "Abdominal_part_of_pectoralis_major_muscle_l")).toBe(true);
    expect(isMisbundledNervousMesh("nervous", "Brachioradialis_muscler")).toBe(true);
    expect(isMisbundledNervousMesh("nervous", "Lateral_head_of_gastrocnemiusl")).toBe(true);
    expect(isMisbundledNervousMesh("nervous", "Deep_part_of_masseterr")).toBe(true);
    expect(isMisbundledNervousMesh("nervous", "Temporalis_musclel")).toBe(true);
    expect(isMisbundledNervousMesh("nervous", "Calcaneal_tendonl")).toBe(true);

    expect(isMisbundledNervousMesh("nervous", "Nerve_to_mylohyoid_musclel")).toBe(false);
    expect(isMisbundledNervousMesh("nervous", "Lateral pectoral nerve.r")).toBe(false);
    expect(isMisbundledNervousMesh("nervous", "Sciatic nerve.r")).toBe(false);
    expect(isMisbundledNervousMesh("nervous", "Precentral gyrus.l")).toBe(false);
    expect(isMisbundledNervousMesh("muscular", "Deltoid muscle.r")).toBe(false);
  });
});
