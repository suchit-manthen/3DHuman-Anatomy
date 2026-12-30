# Real 3D Human Anatomy & Clinical UI Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the toy procedural stick-figure body and sparse UI with genuine, medically segmented multi-system 3D human anatomy GLB models (Male & Female, 2,000–4,000+ selectable structures), medical-grade PBR + ambient-occlusion rendering, and a high-density clinical anatomy workbench connected end-to-end to the Django Ninja API.

**Architecture:** An automated offline acquisition & normalization pipeline (`pipeline/fetch_and_build.mjs` + Python `trimesh`/portable Blender 4.2 LTS + `@gltf-transform/cli`) builds normalized, meter-scaled (`+Y` up), Draco/Meshopt-compressed per-system `.glb` bundles and a unified `asset-manifest.json` from verified open datasets (**Z-Anatomy** whole-body systems, **NIH HuBMAP HRA** `3d-vh-f-united.glb` / `3d-vh-m-united.glb` with real FMA/UBERON crosswalks, and **BoneHub Visible Human Female** 143 CT-segmented bones). On the client, `proceduralBody.ts` is deleted and replaced by an asynchronous, worker-decoded `GltfAnatomyLoader` + `three-mesh-bvh` spatial index, rendered with `RoomEnvironment` studio IBL, `N8AO` crevice ambient occlusion, non-destructive Fresnel/outline selection highlighting, stencil cross-section caps, a 3D Anatomical Orientation Cube, SVG leader-line pin labels, and a responsive clinical UI that never collapses into an empty void on laptop screens.

**Tech Stack:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Three.js `r172+`, `@react-three/fiber` v9, `@react-three/drei` v10, `three-mesh-bvh`, `@react-three/postprocessing` + `postprocessing` + `n8ao`, `@gltf-transform/core` + `@gltf-transform/cli`, Vitest, Python 3.12 (`trimesh`, `numpy`, Django 5.2, Django Ninja 1.8, SQLite FTS5 / PostgreSQL `pg_trgm`).

**Spec:** `ANATOMY_PLATFORM_DEVELOPMENT_PLAN.md` (v1.1 — 100% Free Application, MIT code + `CC BY-SA 4.0` / `CC BY 4.0` assets, Both Male & Female required).

## Global Constraints

- **Zero Procedural Placeholder Bodies:** Delete `apps/web/src/scene/proceduralBody.ts`. Every rendered anatomical structure must come from a real segmented 3D polygon mesh (`.glb`) validated by vertex/triangle count and bounding-box checks.
- **100% Free & License-Clean:** Application code stays MIT; Z-Anatomy derivatives carry `CC BY-SA 4.0` (note: strip or replace any `-NC` sub-meshes such as inner-ear/kidney from third-party Z-Anatomy GLB mirrors using HuBMAP `CC BY 4.0` equivalents, or tag `CC BY-NC-SA 4.0` explicitly in `asset-manifest.json` and `/licenses`); HuBMAP HRA & BoneHub VHF carry `CC BY 4.0`; zero DRM on `.glb` files.
- **Unified Canonical Coordinate Frame:** Every Male and Female `.glb` bundle must be normalized during build to height `1.62m–1.76m`, feet resting on `y = 0`, centered laterally at `x = 0`, `+Y` up, anterior facing `+Z`, so switching Male ↔ Female or toggling systems never shifts, flips, or misaligns organs.
- **Self-Hosted Decoders Only:** Copy Draco (`draco_decoder.wasm`, `draco_wasm_wrapper.js`) and Meshopt decoder assets from `node_modules/three/` into `apps/web/public/decoders/` — never rely on external Google/gstatic CDNs at runtime.
- **Responsive Breakpoint Floor:** Desktop 3-panel workbench stays open by default at `>= 1024px` (using `244px` left / `304px` right compact rails between `1024px–1279px` and `272px` / `344px` at `>= 1280px`). Never auto-collapse both panels into an empty void on 13"–14" laptops (`1024px–1199px`).
- **Performance & iOS Safari Safety:** Per-system progressive streaming (Skeletal loads first `< 4 MB`, remaining systems stream on toggle or background idle); build `MeshBVH` off-thread; cap mobile DPR at `1.5`; dispose unloaded system geometries/materials cleanly.

## Review Focus

1. **Nested GLTF Group Hierarchies Breaking Visibility:** Raw Z-Anatomy and HuBMAP GLBs nest child structures inside parent nodes; hiding a parent group hides unrelated children unless `flattenGltfScene()` detaches every named anatomical mesh to its system group root while preserving world `matrixWorld` transforms. (Pinned in Task 3)
2. **Sanitized / Duplicate GLTF Node Names (`Femur.l` → `Femur_l` or multi-primitive splits):** Blender's glTF exporter splits multi-material meshes into `Mesh_1`, `Mesh_2` primitives under a parent Object and sanitizes punctuation; loader must resolve `userData.za_name` / `userData.structure_key` from node or parent `extras` and group multi-primitive sub-meshes into a single selectable `AnatomyMeshRecord`. (Pinned in Task 3)
3. **Coordinate & Scale Mismatch Across Male (Z-Anatomy) and Female (HuBMAP + BoneHub VHF):** Z-Anatomy uses Blender metric units whereas BoneHub STLs use CT millimeter coordinates (`~1700` units tall, Z-up) and HuBMAP `3d-vh-f-united.glb` has its own origin offset; pipeline normalization must transform and verify `bbox` height within `[1.55, 1.82]` meters and pelvic/organ containment before writing GLBs. (Pinned in Task 1 & Task 2)
4. **Selection Wiping Out Surface Detail:** Replacing a high-resolution bone or brain mesh's material with a flat cyan shader erases sulci, condyles, and texture; selection must preserve the original tissue PBR material and apply non-destructive selection outline + emissive Fresnel rim while dimming unselected neighbors when Ghost/Focus is active. (Pinned in Task 4)
5. **Laptops at 125%–150% Windows Display Scaling (`1024px–1180px` CSS width) Showing an Empty Screen:** Previously, `< 1200px` collapsed both sidebars on load, leaving users staring at an unexplained model with no system toggles; breakpoint tests must verify both rails render open at `1024px` and a compact floating System Quick-Bar remains visible whenever the left rail is manually collapsed. (Pinned in Task 6)

---

## File Structure

### Pipeline & Asset Tooling (`pipeline/`)
- Create: `pipeline/package.json` — isolated Node tooling (`@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `draco3dgltf`, `meshoptimizer`)
- Create: `pipeline/sources.manifest.json` — pinned URLs, checksums, licenses, and coordinate transforms for Z-Anatomy system GLBs / Zenodo archive, HuBMAP `3d-vh-m-united.glb` & `3d-vh-f-united.glb` + `asct-b-3d-models-crosswalk.csv`, and BoneHub VHF skeletal STLs
- Create: `pipeline/scripts/fetch_assets.mjs` — resumable downloader with SHA-256 verification and license notice extraction
- Create: `pipeline/scripts/build_male_bundles.mjs` — normalizes Z-Anatomy + HuBMAP Male GLBs into canonical meter/+Y-up/+Z-forward frame, strips `-NC` sub-meshes (replacing kidney with HuBMAP `CC BY 4.0` kidney), injects `extras.structure_key` & `extras.display_name`, compresses with Meshopt, and outputs `apps/web/public/models/male/*.glb`
- Create: `pipeline/scripts/build_female_bundles.py` — converts BoneHub VHF CT bone STLs (`mm` Z-up → `m` Y-up) + merges/registers HuBMAP `3d-vh-f-united.glb` organs/pelvis/reproductive/vascular systems & DU/SimTK VHF lower-limb muscles into `apps/web/public/models/female/*.glb`
- Create: `pipeline/scripts/generate_catalog.mjs` — extracts all 2,000–4,000+ mesh nodes across Male & Female GLBs, merges HuBMAP FMA/UBERON crosswalk IDs + existing 76 rich clinical cards, and writes `apps/web/public/models/asset-manifest.json` and `apps/api/anatomy/seed_catalog.json`
- Create: `pipeline/tests/validate_bundles.test.mjs` — automated geometry, coordinate-bounds, node-count, and byte-budget tests

### Frontend 3D Engine (`apps/web/src/scene/`)
- Delete: `apps/web/src/scene/proceduralBody.ts` — remove primitive mannequin generator completely
- Create: `apps/web/src/scene/gltfLoader.ts` — singleton `GLTFLoader` wired to self-hosted `DRACOLoader` + `MeshoptDecoder`, progressive per-system fetch with byte progress callbacks, hierarchy flattening (`flattenGltfScene`), and LRU disposal
- Create: `apps/web/src/scene/bvhPicking.ts` — `three-mesh-bvh` prototype patching, async bounds-tree computation, screen-space multi-ray tolerance for thin vessels/nerves, and X-ray click-through filtering
- Modify: `apps/web/src/scene/materials.ts` — realistic biological PBR materials (cortical bone subsurface warmth, hyaline cartilage, anisotropic muscle sheen, wet serous viscera, oxygenated/deoxygenated vessels, epineurium nerve) + non-destructive Fresnel rim shader & ghosting material cache
- Create: `apps/web/src/scene/PostProcessingEffects.tsx` — `N8AO` ambient occlusion + subtle non-destructive `Outline` selection pass (auto-disabled on low-tier mobile GPUs)
- Create: `apps/web/src/scene/OrientationGizmo.tsx` — interactive 3D Anatomical Orientation Cube (`ANT / POST / SUP / INF / L / R`) in top-right of viewport
- Create: `apps/web/src/scene/StencilCrossSection.tsx` — crisp capped cross-section plane rendering solid tissue cut faces instead of hollow back-faces
- Create: `apps/web/src/scene/LeaderLineLabels.tsx` — SVG leader-line pin callouts anchored to 3D landmarks with collision-free margin layout
- Modify: `apps/web/src/scene/AnatomyViewport.tsx` — integrate `RoomEnvironment` IBL, `ContactShadows` (removing toy grey disc stand), `GltfAnatomyLoader`, `PostProcessingEffects`, `OrientationGizmo`, `LeaderLineLabels`, and non-blocking system streaming HUD

### Frontend Clinical UI & Data Layer (`apps/web/src/`)
- Create: `apps/web/src/api/client.ts` — typed API client querying Django Ninja (`/api/v1/structures`, `/search`, `/quizzes`, `/feedback/error-report`) with automatic fallback to `asset-manifest.json` static index
- Modify: `apps/web/src/store/useAnatomyStore.ts` — add per-system loading/progress state (`loadingSystems`, `loadedSystems`), multi-structure selection/breadcrumbs, explode-view factor, render quality preset (`high` | `balanced` | `mobile`), and `>= 1024px` panel defaults
- Create: `apps/web/src/components/QuickSystemRail.tsx` — slim vertical 44px icon rail visible whenever the left drawer is collapsed so users are never stranded without system toggles
- Create: `apps/web/src/components/ViewportBreadcrumbs.tsx` — top-left canvas overlay (`Male · Skeletal › Lower Limb › Femur (Right)`) with 1-click parent isolation and streaming progress indicator
- Modify: `apps/web/src/components/SystemsPanel.tsx` — virtualized/grouped tree supporting 3,000+ real structures per system, per-system download badge & streaming spinner, and regional sub-trees
- Modify: `apps/web/src/components/InspectorPanel.tsx` — display verified FMA & UBERON ontology badges, structure provenance (`Z-Anatomy CC BY-SA 4.0`, `HuBMAP CC BY 4.0`, `BoneHub VHF CC BY 4.0`), neighbor quick-focus pills, and dynamic API hydration
- Modify: `apps/web/src/App.tsx` — fix responsive breakpoints (`>= 1024px` 3-panel layout, `768–1023px` tablet drawers + `QuickSystemRail`, `< 768px` mobile bottom sheet) and refined dissection toolbar
- Create: `apps/web/src/__tests__/gltfFlatten.test.ts`, `apps/web/src/__tests__/responsiveLayout.test.tsx` — Vitest unit & component tests

### Backend Scaling for 3,000+ Structures (`apps/api/`)
- Modify: `apps/api/anatomy/management/commands/seed_anatomy.py` — bulk `bulk_create` / `update_or_create` ingestion of 3,000+ structures, FMA/UBERON IDs, and synonyms from `seed_catalog.json` in `< 3s`
- Modify: `apps/api/anatomy/api.py` — add paginated `/structures` (`limit`/`offset` + `region` filter), SQLite FTS5 / fast indexed prefix+trigram search so 4,000+ concepts search in `< 25ms`, and `/manifest` endpoint
- Create: `apps/api/anatomy/tests.py` — Django API test suite covering 3,000+ structure search latency, FMA/UBERON fields, and quiz grading

---

### Task 1: Real 3D Male Multi-System Asset Acquisition & Normalization Pipeline

**Files:**
- Create: `pipeline/package.json`
- Create: `pipeline/sources.manifest.json`
- Create: `pipeline/scripts/fetch_assets.mjs`
- Create: `pipeline/scripts/build_male_bundles.mjs`
- Test: `pipeline/tests/validate_bundles.test.mjs`

**Interfaces:**
- Produces:
  - Normalized Meshopt-compressed GLB files in `apps/web/public/models/male/`: `skeletal.glb`, `muscular.glb`, `circulatory.glb`, `nervous.glb`, `respiratory.glb`, `digestive.glb`, `urinary.glb`, `reproductive.glb`, `endocrine.glb`, `lymphatic.glb`, `integumentary.glb`
  - Every mesh node inside each GLB carries `extras: { structure_key: string, concept_slug: string, display_name: string, system: SystemSlug, laterality: "left" | "right" | "midline", fma_id?: string, uberon_id?: string, license: string }`

- [ ] **Step 1: Initialize `pipeline/package.json` and write the failing bundle validation test**

Create `pipeline/tests/validate_bundles.test.mjs` using `node:test` and `@gltf-transform/core` `NodeIO`:

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";

test("male skeletal.glb contains real high-detail anatomical meshes in canonical meter space", async () => {
  const p = "../apps/web/public/models/male/skeletal.glb";
  assert.equal(fs.existsSync(p), true, "male/skeletal.glb must exist");
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(p);
  const meshes = doc.getRoot().listMeshes();
  assert.ok(meshes.length >= 120, `Expected >=120 real bone meshes, got ${meshes.length}`);
  let totalVerts = 0;
  for (const m of meshes) {
    for (const prim of m.listPrimitives()) {
      totalVerts += prim.getAttribute("POSITION").getCount();
    }
  }
  assert.ok(totalVerts >= 60000, `Expected real anatomical bone detail (>=60k verts), got ${totalVerts}`);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test pipeline/tests/validate_bundles.test.mjs`
Expected: FAIL with `"male/skeletal.glb must exist"`

- [ ] **Step 3: Implement `fetch_assets.mjs` and `build_male_bundles.mjs`**

Pin verified upstream sources in `pipeline/sources.manifest.json`:
1. Pre-exported Z-Anatomy system GLBs (or Zenodo `10.5281/zenodo.4953712` `Z-Anatomy.zip` + portable Blender 4.2 LTS Windows `.zip` fallback if GitHub raw LFS limits trigger).
2. NIH HuBMAP HRA `3d-vh-m-united.glb` (`https://cdn.humanatlas.io/digital-objects/ref-organ/united-male/v1.5/assets/3d-vh-m-united.glb` or latest active version resolved from `https://ccf-api.hubmapconsortium.org`) + `asct-b-3d-models-crosswalk.csv` (`CC BY 4.0`).

In `build_male_bundles.mjs`:
- Parse upstream GLBs with `@gltf-transform/core`, strip text/helper nodes (`.j`, `.g`, `_label`) and replace any `-NC` upstream kidney/inner-ear mesh with the HuBMAP `CC BY 4.0` kidney mesh.
- Split visceral sub-organs cleanly across our 11 canonical `SystemSlug` bundles (`respiratory`, `digestive`, `urinary`, `reproductive`, `endocrine`, `lymphatic`) using TA/FMA/UBERON crosswalk rules so all 11 UI system toggles control real meshes.
- Compute global skeletal bounding box and apply uniform scale + translation matrix to all 11 system bundles so `minY === 0`, `centerX === 0`, `height` is `1.74m`, `+Y` up, facing `+Z`.
- Run `weld()`, `quantize()`, and `meshopt()` compression (`EXT_meshopt_compression`) and write `apps/web/public/models/male/<system>.glb`.

- [ ] **Step 4: Run validation tests**

Run: `node --test pipeline/tests/validate_bundles.test.mjs`
Expected: PASS (all 11 male `.glb` bundles exist, `>= 120` individual bones, `>= 60,000` skeletal vertices, height within `[1.70, 1.78]` m, every node has `extras.structure_key`).

- [ ] **Step 5: Commit**

```bash
git add pipeline/
git commit -m "feat(pipeline): fetch and normalize real Z-Anatomy + HuBMAP male GLB bundles"
```

---

### Task 2: Real 3D Female Hybrid Assembly (`HuBMAP HRA` + `BoneHub VHF` + `DU/SimTK VHF`)

**Files:**
- Create: `pipeline/scripts/build_female_bundles.py`
- Modify: `pipeline/scripts/generate_catalog.mjs`
- Modify: `pipeline/tests/validate_bundles.test.mjs`

**Interfaces:**
- Consumes: `pipeline/sources.manifest.json`, Male canonical bounding frame from Task 1
- Produces:
  - `apps/web/public/models/female/<system>.glb` aligned to the exact same `y = 0`, `+Y` up, `+Z` forward coordinate frame (`height ~ 1.65m`)
  - `apps/web/public/models/asset-manifest.json` (`AssetManifestV2`)
  - `apps/api/anatomy/seed_catalog.json` (2,000–4,000+ structures with verified `fmaId` / `uberonId` from HuBMAP crosswalk)

- [ ] **Step 1: Extend `validate_bundles.test.mjs` with Female alignment & manifest assertions**

Add test cases asserting:
1. `apps/web/public/models/female/skeletal.glb` and `female/reproductive.glb` exist with real high-vertex meshes (`uterus`, `ovary`, female pelvis, mammary glands, 143 VHF bones or full registered skeleton).
2. Female bounding box `minY` is within `[-0.01, 0.01]` m, height within `[1.58, 1.70]` m, and pelvic organs (`uterus`, `urinary_bladder`) sit geometrically inside the pelvic girdle AABB (Review Focus #3).
3. `asset-manifest.json` lists every node key with non-empty `conceptSlug`, `system`, `bboxMin`, `bboxMax`, and `centroid`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test pipeline/tests/validate_bundles.test.mjs`
Expected: FAIL (`female/skeletal.glb` and `asset-manifest.json` missing)

- [ ] **Step 3: Implement `build_female_bundles.py` and `generate_catalog.mjs`**

- Download HuBMAP `3d-vh-f-united.glb` (`CC BY 4.0`) + BoneHub `02_Female` CT bone STLs (`CC BY 4.0`) (plus DU/SimTK VHF lower-limb muscles `CC BY 4.0`, registering shared upper-body myology/neurovascular layers tagged `provenanceType: "adapted_registered"`).
- Convert CT millimeter Z-up coordinates (`x_mm, y_mm, z_mm`) to viewer meters Y-up (`x / 1000, z / 1000, -y / 1000`), register landmarks (hip acetabula, pubic symphysis, T1, skull base) to match `3d-vh-f-united.glb`, compress via `gltf-transform` Meshopt, and emit `asset-manifest.json` + `seed_catalog.json`.

- [ ] **Step 4: Run validation tests**

Run: `node --test pipeline/tests/validate_bundles.test.mjs`
Expected: PASS (Male + Female GLBs + `asset-manifest.json` verified)

- [ ] **Step 5: Commit**

```bash
git add pipeline/ apps/api/anatomy/seed_catalog.json
git commit -m "feat(pipeline): build registered female GLB atlas and canonical asset manifest"
```

---

### Task 3: Async GLB Streaming Loader, Hierarchy Flattener & Web-Worker BVH Picking

**Files:**
- Delete: `apps/web/src/scene/proceduralBody.ts`
- Modify: `apps/web/package.json` (add `three-mesh-bvh`, `vitest`, `@testing-library/react`, `jsdom`, plus postinstall/build copy of Three Draco/Meshopt decoders to `public/decoders/`)
- Create: `apps/web/src/scene/gltfLoader.ts`
- Create: `apps/web/src/scene/bvhPicking.ts`
- Test: `apps/web/src/__tests__/gltfFlatten.test.ts`

**Interfaces:**
- Produces:
  - `flattenGltfScene(root: THREE.Object3D, system: SystemSlug): Map<string, AnatomyMeshRecord>`
  - `loadSystemBundle(sex: SexModel, system: SystemSlug, tier: "desktop" | "mobile", onProgress?: (loaded: number, total: number) => void): Promise<LoadedSystemGroup>`
  - `pickAnatomyMesh(raycaster: THREE.Raycaster, candidates: THREE.Mesh[], opts: { xrayThreshold: number; pointerType: string }): AnatomyPickHit | null`

- [ ] **Step 1: Install `three-mesh-bvh` & `vitest` and write failing tests in `apps/web/src/__tests__/gltfFlatten.test.ts`**

Write tests covering Review Focus #1 and #2:
1. A nested `THREE.Group` parent (`Pelvis`) containing a child `THREE.Mesh` (`Sciatic_nerve`) is flattened so hiding `Pelvis` (`visible = false`) leaves `Sciatic_nerve` visible at its exact world-space coordinates.
2. Multi-primitive split meshes (`Femur_r_1`, `Femur_r_2` sharing parent `userData.structure_key = "bone_femur_r"`) are grouped into a single `AnatomyMeshRecord` with 2 meshes and a combined world `Box3`.

- [ ] **Step 2: Run Vitest to verify tests fail**

Run: `npm --prefix apps/web test -- --run`
Expected: FAIL (`gltfLoader` module missing)

- [ ] **Step 3: Implement `gltfLoader.ts`, `bvhPicking.ts`, and delete `proceduralBody.ts`**

- Configure `GLTFLoader` with self-hosted `DRACOLoader` (`/decoders/draco/`) and `MeshoptDecoder`.
- Implement `flattenGltfScene()` calling `updateMatrixWorld(true)`, detaching every leaf `THREE.Mesh` to a flat `systemGroup`, baking `matrixWorld`, reading `userData.structure_key` / `za_name` from mesh or ancestor nodes, and deduplicating base materials.
- Patch `THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree`, `disposeBoundsTree`, and `THREE.Mesh.prototype.raycast = acceleratedRaycast` (`firstHitOnly = true`), plus a 5-ray screen-space cross pattern (`±6px`) on touch/thin vessels so small arteries and nerves are effortless to click.
- Delete `apps/web/src/scene/proceduralBody.ts`.

- [ ] **Step 4: Run Vitest to verify tests pass**

Run: `npm --prefix apps/web test -- --run`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/
git commit -m "feat(scene): replace procedural body with real GLB streaming loader and BVH raycasting"
```

---

### Task 4: Medical-Grade Rendering — Studio IBL, `N8AO`, Biological PBR, Outline Selection & 3D Gizmo

**Files:**
- Modify: `apps/web/package.json` (add `postprocessing`, `@react-three/postprocessing`, `n8ao`)
- Modify: `apps/web/src/scene/materials.ts`
- Create: `apps/web/src/scene/PostProcessingEffects.tsx`
- Create: `apps/web/src/scene/OrientationGizmo.tsx`
- Create: `apps/web/src/scene/StencilCrossSection.tsx`
- Modify: `apps/web/src/scene/AnatomyViewport.tsx`

**Interfaces:**
- Consumes: `loadSystemBundle` and `pickAnatomyMesh` from Task 3
- Produces:
  - `applyTissueMaterials(record: AnatomyMeshRecord, gltfMat: THREE.Material | null, pool: BiologicalMaterialPool): void`
  - Non-destructive selection state: selected meshes keep their anatomical texture/PBR material and register into `<PostProcessingEffects selectedMeshes={...} />` (`Outline` + subtle Fresnel rim) instead of turning into flat solid cyan (Review Focus #4).

- [ ] **Step 1: Write unit test verifying selection preserves underlying tissue material**

Add test in `apps/web/src/__tests__/gltfFlatten.test.ts` asserting `setSelectionVisualState(record, true)` does **not** overwrite `mesh.material.map` or base bone/muscle albedo color, instead toggling rim `emissive` tint and returning the mesh array for the screen-space outline pass.

- [ ] **Step 2: Run Vitest to verify it fails**

Run: `npm --prefix apps/web test -- --run`
Expected: FAIL

- [ ] **Step 3: Implement studio IBL, `N8AO`, tissue shaders, stencil cross-section, and 3D Orientation Cube**

- **Environment & Lighting (`AnatomyViewport.tsx`):** Generate a `THREE.PMREMGenerator` texture from Three's built-in `RoomEnvironment` on canvas init (`scene.environment = envTex`, `scene.environmentIntensity = 0.55`) paired with a warm key light, cool fill, and back rim light. Remove the plastic grey `<circleGeometry>` pedestal and use subtle `<ContactShadows opacity={0.32} blur={2.4} />`.
- **Crevice Depth (`PostProcessingEffects.tsx`):** Add `<EffectComposer multisampling={4}><N8AO aoRadius={0.08} intensity={2.2} distanceFalloff={0.6} /><Outline ... /></EffectComposer>` on `high` / `balanced` quality presets (auto-bypassed on constrained mobile GPUs).
- **Biological PBR (`materials.ts`):** Preserve vertex colors / baked albedo maps exported from Z-Anatomy/HuBMAP when present; enhance roughness/sheen/clearcoat per tissue class (ivory cortical bone `roughness: 0.54`, striated moist muscle `sheen: 0.45, sheenColor: #ff9a9a`, wet serous viscera `clearcoat: 0.55, ior: 1.43`, translucent skin `transmission` / `alphaHash` ghosting).
- **3D Anatomical Orientation Cube (`OrientationGizmo.tsx`):** Interactive clickable 3D cube in top-right corner labeled `ANT`, `POST`, `SUP`, `INF`, `LEFT`, `RIGHT` synced to camera rotation.
- **Capped Cross-Section (`StencilCrossSection.tsx`):** Render a crisp anatomical cut-plane indicator ring and solid tissue cap face when Axial, Sagittal, or Coronal slicing is active.

- [ ] **Step 4: Run Vitest & production typecheck**

Run: `npm --prefix apps/web test -- --run && npm --prefix apps/web run typecheck`
Expected: PASS (`0` errors)

- [ ] **Step 5: Commit**

```bash
git add apps/web/
git commit -m "feat(render): add RoomEnvironment IBL, N8AO ambient occlusion, outline selection, and 3D orientation cube"
```

---

### Task 5: Scale Django Ninja API & Frontend Data Layer to 3,000+ Real Structures

**Files:**
- Modify: `apps/api/anatomy/management/commands/seed_anatomy.py`
- Modify: `apps/api/anatomy/api.py`
- Create: `apps/api/anatomy/tests.py`
- Create: `apps/web/src/api/client.ts`

**Interfaces:**
- Consumes: `apps/api/anatomy/seed_catalog.json` and `apps/web/public/models/asset-manifest.json` from Task 2
- Produces:
  - `GET /api/v1/structures?system=&region=&q=&limit=100&offset=0`
  - `GET /api/v1/structures/{slug}` (with verified `fma_id`, `uberon_id`, `instances[]`, `relations[]`)
  - `GET /api/v1/search?q=&system=&limit=20` (`< 25ms` across 3,000+ structures)
  - `fetchStructureDetail(slug: string): Promise<StructureDetailDTO>` (queries live API with offline manifest fallback)

- [ ] **Step 1: Write Django test suite in `apps/api/anatomy/tests.py`**

Assert:
1. `seed_anatomy` ingests the full generated catalog (`>= 1,000` structures) idempotently using bulk operations.
2. `GET /api/v1/search?q=femur` and typo query `GET /api/v1/search?q=sternocladomastoid` return ranked matches in `< 50ms`.
3. `GET /api/v1/structures/heart` returns non-null verified `uberon_id` / `fma_id` crosswalk values from HuBMAP.

- [ ] **Step 2: Run Django tests to verify they fail**

Run: `apps/api/.venv/Scripts/python.exe apps/api/manage.py test anatomy`
Expected: FAIL

- [ ] **Step 3: Optimize `seed_anatomy.py`, `api.py`, and create `apps/web/src/api/client.ts`**

- Replace per-row loops in `seed_anatomy.py` with batched `bulk_create(..., update_conflicts=True)` inside `transaction.atomic()`.
- Optimize SQLite search in `api.py` to pre-filter with indexed `istartswith` / `icontains` / trigram candidates before `SequenceMatcher` scoring so 4,000 rows evaluate in milliseconds (keeping PostgreSQL `pg_trgm` `GinIndex` path when on Postgres).
- Wire `apps/web/src/api/client.ts` into Search, Inspector, Quiz submission, and Error Reporting, falling back cleanly to `asset-manifest.json` if the backend isn't running.

- [ ] **Step 4: Run Django tests and seed local database**

Run: `apps/api/.venv/Scripts/python.exe apps/api/manage.py test anatomy && apps/api/.venv/Scripts/python.exe apps/api/manage.py seed_anatomy`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/api/ apps/web/src/api/
git commit -m "feat(api): scale Django seeding and search to full 3D structure catalog with FMA/UBERON IDs"
```

---

### Task 6: Medical-Grade Clinical Workbench UI, SVG Leader-Line Pins & Responsive Fix

**Files:**
- Modify: `apps/web/src/store/useAnatomyStore.ts`
- Create: `apps/web/src/components/QuickSystemRail.tsx`
- Create: `apps/web/src/components/ViewportBreadcrumbs.tsx`
- Create: `apps/web/src/scene/LeaderLineLabels.tsx`
- Modify: `apps/web/src/components/SystemsPanel.tsx`
- Modify: `apps/web/src/components/InspectorPanel.tsx`
- Modify: `apps/web/src/App.tsx`
- Test: `apps/web/src/__tests__/responsiveLayout.test.tsx`

**Interfaces:**
- Consumes: `asset-manifest.json`, `apps/web/src/api/client.ts`, streaming callbacks from Task 3

- [ ] **Step 1: Write failing responsive layout test (`responsiveLayout.test.tsx`)**

Pin Review Focus #5:
- Render `<App />` (with mocked WebGL viewport container) at `window.innerWidth = 1080` (typical 13"–14" Windows laptop at 125%–150% DPI).
- Assert **both** the Systems navigation panel and Structure Inspector panel are **visible by default** (not collapsed into an empty void).
- Collapse the left drawer manually and assert `<QuickSystemRail />` remains visible with 1-click toggles for all 11 systems.

- [ ] **Step 2: Run Vitest to verify it fails**

Run: `npm --prefix apps/web test -- --run`
Expected: FAIL (at `1080px`, `isTablet` currently collapses both drawers and `QuickSystemRail` does not exist)

- [ ] **Step 3: Implement the clinical UI upgrade**

1. **Responsive Breakpoints (`App.tsx`):**
   - `>= 1280px` (`desktop-wide`): `272px` left rail + `344px` right inspector open by default.
   - `1024px–1279px` (`desktop-compact`): `236px` left rail + `296px` right inspector **open by default** — zero empty grey void!
   - `768px–1023px` (`tablet`): `QuickSystemRail` (`48px` vertical icon dock) always visible on left + slide-over Inspector drawer.
   - `< 768px` (`mobile`): Canvas-first + 3-detent Bottom Sheet + floating top search & Male/Female pill.
2. **Viewport Overlays (`ViewportBreadcrumbs.tsx` & `LeaderLineLabels.tsx`):**
   - Top-left clinical breadcrumb trail (`Male · Skeletal System › Lower Limb › Femur (Right)`) + non-blocking streaming pill (`Streaming Muscular System · 2.4 MB...`).
   - SVG `<line>` leader lines connecting 3D anatomical centroids to crisp margin callout tags with automatic vertical collision repulsion.
3. **Virtualized Systems Tree (`SystemsPanel.tsx`):**
   - Group 3,000+ structures cleanly by System → Sub-region/Category with instant filter input, loaded/unloaded indicator, and 1-click Solo / Opacity / Hide.
4. **Upgraded Inspector (`InspectorPanel.tsx`):**
   - Clickable `FMA` and `UBERON` ontology pills, source dataset provenance badge (`Z-Anatomy CC BY-SA 4.0` / `HuBMAP HRA CC BY 4.0` / `BoneHub VHF CC BY 4.0`), `Focus Camera` button, `Ghost Others` X-ray button, and progressive fallback descriptions for minor sub-branches (`Ramus`, `Arteriole`, `Ligament`) synthesized from system + region + taxonomy hierarchy when full long-form prose hasn't been authored yet.

- [ ] **Step 4: Run Vitest and full production build**

Run: `npm --prefix apps/web test -- --run && npm --prefix apps/web run build`
Expected: PASS (`0` TypeScript or test errors)

- [ ] **Step 5: Commit**

```bash
git add apps/web/
git commit -m "feat(ui): clinical workbench overhaul, SVG leader-line callouts, and laptop breakpoint fix"
```

---

### Task 7: End-to-End Browser Visual Verification & Performance Audit

**Files:**
- Modify: `README.md` (document new `pipeline` build command and running full stack)

- [ ] **Step 1: Boot both Django Ninja API (`:8000`) and Vite frontend (`:5173`)**

Run:
- `apps\api\.venv\Scripts\python.exe apps\api\manage.py runserver 8000`
- `npm --prefix apps/web run dev -- --port 5173 --host 127.0.0.1`

- [ ] **Step 2: Visual & Functional Browser Audit across Desktop (`1440x900`), Compact Laptop (`1080x760`), and Mobile (`390x844`)**

Verify with live browser screenshots:
1. **Skeleton Audit:** Real skull orbits, nasal cavity, teeth, sutured calvaria, true curved ribs, costal cartilages, anatomical vertebrae with spinous/transverse processes, real pelvic ilium/obturator foramen, real femoral trochanters/condyles, and real phalanges — **zero** procedural cylinders or spheres anywhere.
2. **Multi-System Layering & Shading:** Toggle Muscular, Circulatory, Nervous, Visceral organs, and translucent Skin; confirm `N8AO` crevice depth, wet visceral highlights, non-destructive outline selection, and smooth 60 FPS orbiting.
3. **Male ↔ Female Parity:** Toggle Female model; verify proper alignment of skeleton, pelvic/reproductive organs (`Uterus`, `Ovaries`), mammary glands, and VHF L6 variant notice.
4. **Compact Laptop (`1080x760`) & Mobile (`390x844`):** Confirm sidebars stay visible at `1080px` with zero bottom-dock overlap, and mobile bottom sheet frames selected organs cleanly in the upper viewport.
5. **Console & Network:** `0` JS errors, `0` WebGL warnings, `0` failed network/API requests.

- [ ] **Step 3: Commit final polish & documentation**

```bash
git add README.md
git commit -m "docs: document real 3D GLB pipeline and full-stack startup"
```
