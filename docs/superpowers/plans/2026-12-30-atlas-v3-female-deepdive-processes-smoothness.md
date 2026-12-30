# Corpus Atlas v3 Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task using TDD and verification-before-completion.

**Goal:** Deliver a complete head-to-toe Female 3D anatomy atlas (Option B), vivid amber-gold high-visibility highlighting, floating textbook Quick-Info Cards with an animated split-screen Deep-Dive Studio, interactive step-by-step System Process Slideshows (starting with Respiratory + Cardiovascular, Digestive, Nervous, Renal, Female Reproductive), and silky-smooth 60 FPS on-demand rendering.

**Architecture:** Runtime license-clean composite assembly registers `public/models/female/*.glb` (NIH HRA, `CC BY 4.0`, with simplified breast/skin geometry) into female-proportioned shared Z-Anatomy whole-body systems (`CC BY-SA 4.0`) while excluding duplicate pelvis/spine and all male reproductive structures. Viewport performance shifts to `frameloop="demand"`, baked `<ContactShadows frames={1}>`, drag-time quality regression, and idle-chunked BVH construction. Quick-Info Card, Deep-Dive Studio (view-offset right-half floating 3D stage + left-half textbook sheet), and Process Slideshows drive a single Zustand store cleanly.

**Tech Stack:** React 19, TypeScript 5, Three.js 0.172, React Three Fiber v9, Drei v10, `@react-three/postprocessing`, `three-mesh-bvh`, `@gltf-transform/functions` (`meshoptimizer`), Tailwind CSS v4, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-30-atlas-v3-female-deepdive-processes-smoothness-design.md`

## Global Constraints
- Zero license mixing on disk: `apps/web/public/models/female/` stays strictly `CC BY 4.0`; `apps/web/public/models/male/` stays strictly `CC BY-SA 4.0`.
- Every Female mode structure displays its true source (`NIH HRA · CC-BY-4.0` vs `Z-Anatomy Shared Reference · CC-BY-SA-4.0`).
- Zero male reproductive organs (`prostate`, `testis_*`, `penis`, `epididymis_*`, `seminal_gland_*`, `ductus_deferens_*`, `ejaculatory_duct_*`) and zero duplicate male spine/pelvis bones appear in Female mode.
- Accessibility: visible Play/Pause controls (no `aria-pressed` when label toggles), `Escape` exits Deep Dive and Process Slideshow, programmatic focus shift on entering/exiting Deep Dive, per-rule `prefers-reduced-motion` (remove global `0.01ms` reset).
- Keep desktop `>= 1024px` compact laptop dual-panel compatibility intact (`responsiveLayout.test.tsx`).

## Review Focus
1. **Female Spatial Alignment & Zero Overlap:** Switching to Female must never show two overlapping pelvises/spines or misaligned floating breasts; NIH HRA sacrum (`[0.0001, 0.882, -0.047]`) must align within `< 10 mm` of shared thoracic/lumbar anchor.
2. **Tiny-Organ Highlight Legibility:** Clicking a 1–2 cm structure (carpal bone, cervical vertebra, pituitary, nerve branch) must remain unmistakably visible via amber-gold PBR highlight + x-ray silhouette outline even when partially occluded.
3. **Deep-Dive State Restoration:** Entering Deep Dive after hiding/isolating custom layers and clicking `← Back to Full Body` (or pressing `Escape`) must restore the exact previous systems, visibility, camera view offset (`clearViewOffset()`), and camera position without leaving the body stuck hidden or shifted off-center.
4. **On-Demand Frame Wakeups (`frameloop="demand"`):** Switching to demand rendering must NEVER cause frozen camera eases, stuck GLB loads, invisible outline updates, or frozen Deep-Dive turntable rotation — every state mutation and active animation loop must call `invalidate()`.
5. **Process Slideshow Cross-Sex Reliability:** Running the Respiratory, Cardiovascular, Digestive, Nervous, and Renal slideshows in BOTH Male and Female modes must always resolve real 3D organ IDs and highlight/frame real meshes without blank steps.

---

### Task 1: Optimize Female Skin GLB & Build Complete Female Option-B Composite Loader

**Files:**
- Create: `pipeline/scripts/optimize_female_skin.mjs`
- Create: `apps/web/src/scene/femaleComposite.ts`
- Modify: `apps/web/src/data/types.ts`
- Modify: `apps/web/src/data/enrichment.ts`
- Modify: `apps/web/src/scene/gltfLoader.ts`
- Modify: `apps/web/src/store/useAnatomyStore.ts`
- Modify: `apps/web/src/components/LicensesView.tsx`
- Modify: `apps/web/src/components/SystemsPanel.tsx`
- Modify: `apps/web/src/components/ViewportBreadcrumbs.tsx`
- Test: `apps/web/src/__tests__/femaleComposite.test.ts`

**Interfaces:**
- Produces in `femaleComposite.ts`:
  - `FEMALE_HRA_SCALE = 0.975`, `FEMALE_HRA_OFFSET: [number, number, number] = [0.008, 0.791, 0.080]`
  - `FEMALE_SHARED_SCALE = 0.955`
  - `isExcludedFromFemaleShared(system: SystemSlug, organ: ManifestOrgan): boolean`
  - `buildCompleteFemaleManifest(femaleHra: AtlasManifest, maleRef: AtlasManifest): AtlasManifest`
  - `getSystemBundleSources(sex: SexModel, system: SystemSlug): { url: string; sourceRole: "male-native" | "female-hra" | "female-shared"; scale: number; offset: [number, number, number] }[]`

- [ ] **Step 1: Write failing test `apps/web/src/__tests__/femaleComposite.test.ts`**
  Assert:
  1. `buildCompleteFemaleManifest()` merges NIH HRA Female + non-overlapping shared systems into all 13 systems with `>= 2500` organs.
  2. Zero male reproductive IDs (`prostate`, `testis_l`, `glans_penis`) and zero duplicate male `sacrum`/`hip_bone_r`/`vertebra_t1` appear from the shared layer.
  3. Authentic female organs (`vertebra_l6`, `body_of_uterus`, `body_of_breast_l`) carry `sourceLicense: "CC-BY-4.0"` and `sourceRole: "female-hra"`, while shared skull/lungs/muscles (`frontal_bone`, `trachea`, `diaphragm`) carry `sourceLicense: "CC-BY-SA-4.0"` and `sourceRole: "female-shared"`.
  4. `getSystemBundleSources("female", "skeletal")` returns BOTH `female-hra` (`skeletal_female.glb` with `[0.008, 0.791, 0.080]`, `scale 0.975`) AND `female-shared` (`skeletal_male.glb` with `scale 0.955`); `getSystemBundleSources("female", "reproductive")` returns ONLY `female-hra`.
- [ ] **Step 2: Run test to verify RED**
  Run: `npm --prefix apps/web test -- --run src/__tests__/femaleComposite.test.ts`
  Expected: FAIL (module not found).
- [ ] **Step 3: Optimize `female/integumentary_female.glb` via `pipeline/scripts/optimize_female_skin.mjs`**
  Install `@gltf-transform/functions` + `meshoptimizer` in `pipeline/` and simplify `integumentary_female.glb` from `1,054,561` vertices down to `< 180,000` vertices while keeping all 16 named breast/mammary/areola/nipple nodes intact and re-encoding Draco cleanly. Re-verify `node --test pipeline/tests/validate_bundles.test.mjs` passes 4/4.
- [ ] **Step 4: Implement `femaleComposite.ts`, update `types.ts`, `enrichment.ts`, `gltfLoader.ts`, `useAnatomyStore.ts`, `SystemsPanel.tsx`, `ViewportBreadcrumbs.tsx`, and `LicensesView.tsx`**
  - Update `ManifestOrgan` optional fields `sourceRole?: "male-native" | "female-hra" | "female-shared"`, `sourceLicense?: "CC-BY-4.0" | "CC-BY-SA-4.0"`, `sourceCredit?: string`.
  - Update `fetchAtlasManifest("female")` to fetch both `/models/female/manifest_female.json` and `/models/male/manifest.json` and return `buildCompleteFemaleManifest(femaleHra, maleRef)`.
  - Update `loadSystemBundle()` to load all sources from `getSystemBundleSources(sex, system)`, apply per-source scale & offset cleanly onto each flattened mesh's world matrix, filter excluded shared nodes via `isExcludedFromFemaleShared()`, and merge into one `LoadedSystemGroup`.
  - Update `getPresetCamera("female", ...)` to match full whole-body female framing (`y ∈ [0.008..1.63]`, center `[0, 0.82, 0.01]`, `pos: [0.44, 0.90, 3.04]`).
  - Update `LicensesView.tsx`, `SystemsPanel.tsx`, and `ViewportBreadcrumbs.tsx` to show accurate Complete Female dual-source attribution (`Female Whole-Body · NIH HRA CC BY 4.0 + Z-Anatomy CC BY-SA 4.0`).
- [ ] **Step 5: Run tests to verify GREEN**
  Run: `npm --prefix apps/web test -- --run src/__tests__/femaleComposite.test.ts` and `node --test pipeline/tests/validate_bundles.test.mjs`
  Expected: PASS.

---

### Task 2: High-Visibility Amber-Gold Selection Highlighter & X-Ray Outline

**Files:**
- Modify: `apps/web/src/scene/materials.ts`
- Modify: `apps/web/src/scene/PostProcessingEffects.tsx`
- Test: `apps/web/src/__tests__/gltfFlatten.test.ts`

**Interfaces:**
- Produces in `materials.ts`:
  - `getSelectionHighlightMaterial(baseMat, cache, clippingPlanes, isHover?: boolean): THREE.MeshStandardMaterial` — blends underlying tissue color with luminous amber-gold (`#ffb81c`), sets `emissive = #ff9500`, `emissiveIntensity = 0.85` (hover: `#ffd15c`, `0.42`), preserves `bumpMap`, and sets `toneMapped = false` only if needed or keeps crisp ACES luminance pop.
- Updates `PostProcessingEffects.tsx`: `<Outline>` uses `visibleEdgeColor={0xffc233}`, `hiddenEdgeColor={0xff8800}`, `edgeStrength={5.5}`, `xRay={true}` so small occluded organs glow cleanly through overlapping anatomy.

- [ ] **Step 1: Add failing highlighter assertions to `apps/web/src/__tests__/gltfFlatten.test.ts`**
  Assert `getSelectionHighlightMaterial(pool.bone, ...)` has warm amber-gold emissive (`r > 0.85, g > 0.45, b < 0.25`), `emissiveIntensity >= 0.75`, preserves `bumpMap`, and stays visually distinct from hover (`selected.emissiveIntensity > hover.emissiveIntensity`).
- [ ] **Step 2: Run test to verify RED**
  Run: `npm --prefix apps/web test -- --run src/__tests__/gltfFlatten.test.ts`
  Expected: FAIL (current teal `#0e8a96` has `r < 0.1` and `emissiveIntensity = 0.42`).
- [ ] **Step 3: Implement vivid Amber-Gold PBR selection + X-Ray `<Outline>` in `materials.ts` and `PostProcessingEffects.tsx`**
- [ ] **Step 4: Run test to verify GREEN**
  Run: `npm --prefix apps/web test -- --run src/__tests__/gltfFlatten.test.ts`
  Expected: PASS.

---

### Task 3: Ultra-Smooth 60 FPS On-Demand Engine, Idle-Chunked BVH & Compositor Motion

**Files:**
- Modify: `apps/web/src/scene/bvhPicking.ts`
- Modify: `apps/web/src/scene/gltfLoader.ts`
- Modify: `apps/web/src/scene/AnatomyViewport.tsx`
- Modify: `apps/web/src/scene/PostProcessingEffects.tsx`
- Modify: `apps/web/src/index.css`
- Test: `apps/web/src/__tests__/bvhScheduler.test.ts`

**Interfaces:**
- Produces in `bvhPicking.ts`:
  - `scheduleIdleBvhBuild(meshes: THREE.Mesh[], chunkBudgetMs?: number): () => void` — indexes BVH trees incrementally in `<= 5 ms` slices per animation/idle frame (returns cancel fn) while still supporting immediate `buildMeshBvh(mesh)`.
- Updates `AnatomyViewport.tsx`:
  - `<Canvas frameloop="demand" dpr={isInteracting ? 1 : (isMobile ? [1, 1.5] : [1, 2])}>`
  - `<ContactShadows frames={1} key={shadowKey} ... />`
  - `OrbitControls` `onStart` -> sets interacting true (pauses hover raycasts & N8AO); `onChange` -> calls `invalidate()`; `onEnd` -> debounced 180ms restore of crisp N8AO & DPR + `invalidate()`.
  - Continuous `invalidate()` only while `activeGoal.current !== null` OR (`deepDiveOpen && deepDiveSpinning && !reducedMotion`).
- Updates `index.css`:
  - Remove global `* { animation-duration: 0.01ms !important }` anti-pattern (per Modern Web Guidance `motion`), replace with targeted per-component `@starting-style` + `cubic-bezier(0.16, 1, 0.3, 1)` animations and clean `@media (prefers-reduced-motion: reduce)` overrides.

- [ ] **Step 1: Write failing test `apps/web/src/__tests__/bvhScheduler.test.ts`**
  Assert `scheduleIdleBvhBuild(meshes)` builds `boundsTree` across 15 meshes asynchronously across frames without throwing, and calling its returned `cancel()` stops pending chunks cleanly.
- [ ] **Step 2: Run test to verify RED**
  Run: `npm --prefix apps/web test -- --run src/__tests__/bvhScheduler.test.ts`
  Expected: FAIL (`scheduleIdleBvhBuild` not exported).
- [ ] **Step 3: Implement `scheduleIdleBvhBuild`, `frameloop="demand"`, baked `<ContactShadows frames={1}>`, drag-time quality regression, throttled hover picking, and clean compositor CSS motion rules**
- [ ] **Step 4: Run test to verify GREEN**
  Run: `npm --prefix apps/web test -- --run src/__tests__/bvhScheduler.test.ts`
  Expected: PASS.

---

### Task 4: Crisp Textbook Knowledge Base & Floating Quick-Info Card

**Files:**
- Create: `apps/web/src/data/textbookFacts.ts`
- Create: `apps/web/src/components/QuickStructureCard.tsx`
- Modify: `apps/web/src/data/enrichment.ts`
- Test: `apps/web/src/__tests__/quickCard.test.tsx`

**Interfaces:**
- Produces in `textbookFacts.ts`:
  - `export interface TextbookBrief { summary: string; keyBullets: string[]; landmarks: string[]; bloodSupply: string; innervation: string; attachmentsOrRelations: string; clinicalPearl: string; referenceSource: string; }`
  - `getTextbookBrief(info: ResolvedOrganInfo): TextbookBrief` — returns concise, scannable textbook-grounded facts (*Gray's Anatomy*, *Moore's Clinically Oriented Anatomy*, *Netter's Atlas*, *TA2*) for 60+ high-yield structures and generates tight, accurate short-form anatomical specs for all 3,742 structures (every bullet `<= 115 chars`).
- Produces in `QuickStructureCard.tsx`:
  - `<QuickStructureCard onOpenDeepDive={() => void} />` — compact animated floating viewport card shown on single-click structure selection (hidden during Deep Dive, Process Slideshow, or Spatial Pin quiz), displaying Name + Latin, System badge, 1-line summary, 3 crisp bullet chips, quick `Hide`/`Isolate`, and prominent `Deep Dive →` CTA.

- [ ] **Step 1: Write failing test `apps/web/src/__tests__/quickCard.test.tsx`**
  Assert:
  1. `getTextbookBrief()` returns crisp concise summary (`<= 140 chars`), 3+ short bullets, and textbook reference attribution for both curated organs (`femur_r`, `trachea`, `body_of_uterus`) and arbitrary uncurated structures.
  2. Rendering `<QuickStructureCard>` with a selected organ displays its name, concise bullets, and triggers `onOpenDeepDive` when clicking `Deep Dive`.
- [ ] **Step 2: Run test to verify RED**
  Run: `npm --prefix apps/web test -- --run src/__tests__/quickCard.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implement `textbookFacts.ts` and `QuickStructureCard.tsx`**
- [ ] **Step 4: Run test to verify GREEN**
  Run: `npm --prefix apps/web test -- --run src/__tests__/quickCard.test.tsx`
  Expected: PASS.

---

### Task 5: Animated Split-Screen Deep-Dive Studio (Right Floating 3D + Left Study Sheet + Back)

**Files:**
- Create: `apps/web/src/components/DeepDiveStudio.tsx`
- Modify: `apps/web/src/store/useAnatomyStore.ts`
- Modify: `apps/web/src/scene/AnatomyViewport.tsx`
- Modify: `apps/web/src/App.tsx`
- Test: `apps/web/src/__tests__/deepDive.test.tsx`

**Interfaces:**
- Produces in `useAnatomyStore.ts`:
  - `deepDiveOpen: boolean`
  - `deepDiveSpinning: boolean`
  - `preDeepDiveSnapshot: { snapshot: AnatomySnapshot; cameraPos?: [number, number, number]; cameraTarget?: [number, number, number] } | null`
  - `enterDeepDive: (organId?: string) => void` — saves current snapshot, isolates selected organ cleanly, enables floating turntable spin (respecting `prefers-reduced-motion`).
  - `exitDeepDive: () => void` — restores exact saved `visibleSystems`, `hiddenKeys`, `isolatedKeys`, `ghostOthers`, and resets camera smoothly.
  - `toggleDeepDiveSpin: () => void`
- Updates `AnatomyViewport.tsx`:
  - When `deepDiveOpen` is true on desktop (`!isMobile`), applies `camera.setViewOffset(w, h, -w * 0.23, 0, w, h)` so the isolated 3D structure floats squarely centered in the **RIGHT half** of the screen (on mobile, shifts to upper half), flies camera to hero framing, and smoothly rotates + subtly levitates the isolated structure until the user drags or clicks `Pause Spin`.
  - When `deepDiveOpen` exits, immediately calls `camera.clearViewOffset()` + `camera.updateProjectionMatrix()` and restores smooth full-body framing!
- Produces in `DeepDiveStudio.tsx`:
  - Left-side animated clinical study sheet (`width: 46%` on desktop, `max-w-[560px]`) with `← Back to Full Body` button, `Pause Spin` / `Auto-Rotate` toggle (no conflicting `aria-pressed`), focus routing (`tabIndex={-1}` on heading), concise structured textbook cards (At a Glance, Landmarks, Blood Supply & Innervation, Clinical Pearl, Related Structures jump chips, Micro-Anatomy Inset trigger), and `Escape` key handler.

- [ ] **Step 1: Write failing test `apps/web/src/__tests__/deepDive.test.tsx`**
  Assert:
  1. Calling `enterDeepDive()` isolates the selected organ, opens Deep Dive, renders the Left Study Sheet with `← Back to Full Body` and `Pause Rotation` controls.
  2. Clicking `← Back to Full Body` (or pressing `Escape`) closes Deep Dive and restores the exact prior `visibleSystems` & `isolatedKeys` snapshot.
- [ ] **Step 2: Run test to verify RED**
  Run: `npm --prefix apps/web test -- --run src/__tests__/deepDive.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implement Deep-Dive state in `useAnatomyStore.ts`, right-half floating 3D choreography in `AnatomyViewport.tsx`, `DeepDiveStudio.tsx`, and wire into `App.tsx`**
- [ ] **Step 4: Run test to verify GREEN**
  Run: `npm --prefix apps/web test -- --run src/__tests__/deepDive.test.tsx`
  Expected: PASS.

---

### Task 6: Interactive "How It Works" System Process Slideshows (Respiratory + Major Systems)

**Files:**
- Create: `apps/web/src/data/systemProcesses.ts`
- Create: `apps/web/src/components/ProcessSlideshow.tsx`
- Modify: `apps/web/src/store/useAnatomyStore.ts`
- Modify: `apps/web/src/scene/AnatomyViewport.tsx`
- Modify: `apps/web/src/App.tsx`
- Test: `apps/web/src/__tests__/systemProcesses.test.ts`

**Interfaces:**
- Produces in `systemProcesses.ts`:
  - `export interface ProcessSlide { id: string; stageLabel: string; title: string; organId: string; femaleOrganId?: string; highlightOrganIds: string[]; femaleHighlightOrganIds?: string[]; visibleSystems: SystemSlug[]; ghostOthers?: boolean; summary: string; mechanismBullets: string[]; clinicalTip?: string; microInset?: MicroInsetSlug; cameraOffset?: [number, number, number]; }`
  - `export interface SystemProcessDeck { id: string; title: string; shortTitle: string; system: SystemSlug; accentHex: string; preferredSex?: SexModel; subtitle: string; slides: ProcessSlide[]; }`
  - `SYSTEM_PROCESSES: SystemProcessDeck[]` covering **Respiratory** (default #1), **Cardiovascular**, **Digestive**, **Nervous**, **Urinary / Renal**, and **Female Reproductive**.
- Produces in `useAnatomyStore.ts`:
  - `activeProcessId: string | null`, `activeProcessStep: number`, `processHighlightIds: string[]`
  - `startProcess: (processId: string | null) => void`, `setProcessStep: (step: number) => void`
- Produces in `ProcessSlideshow.tsx`:
  - Interactive slideshow overlay card + pathway step bar (`Nasal Cavity → Pharynx → Trachea → Bronchi → Lungs → Diaphragm`) with system switcher pills, Prev/Next, Auto-Play / Pause toggle, `Deep Dive Organ` shortcut, 1-click Micro-Inset launcher (Alveolus / Capillary Bed / Nephron), and `Exit` (`Escape`).

- [ ] **Step 1: Write failing test `apps/web/src/__tests__/systemProcesses.test.ts`**
  Assert:
  1. `SYSTEM_PROCESSES` includes `respiratory` as the first deck (6 slides covering nasal cavity, pharynx/larynx, trachea, bronchi, lungs, diaphragm) plus `cardiovascular`, `digestive`, `nervous`, `renal`, and `female-reproductive`.
  2. Every single slide's `organId` and `highlightOrganIds` exist inside `apps/web/public/models/male/manifest.json` (and every `femaleOrganId` / female-reproductive ID exists inside `apps/web/public/models/female/manifest_female.json`).
  3. Advancing slides via `startProcess("respiratory")` and `setProcessStep(2)` updates `visibleSystems`, `processHighlightIds`, and `focusRequestOrganId`.
- [ ] **Step 2: Run test to verify RED**
  Run: `npm --prefix apps/web test -- --run src/__tests__/systemProcesses.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `systemProcesses.ts`, `ProcessSlideshow.tsx`, store hooks, viewport highlight integration (`processHighlightIds` renders with vivid amber-gold + outline), and header `Processes` mode button in `App.tsx`**
- [ ] **Step 4: Run test to verify GREEN**
  Run: `npm --prefix apps/web test -- --run src/__tests__/systemProcesses.test.ts`
  Expected: PASS.

---

### Task 7: Full Verification, Production Build & Live Browser Visual QA

- [ ] **Step 1: Run complete automated test suites & production build**
  - `node --test pipeline/tests/validate_bundles.test.mjs` -> 4/4 PASS
  - `apps/api/.venv/Scripts/python.exe apps/api/manage.py test anatomy --verbosity 2` -> 3/3 PASS
  - `npm --prefix apps/web test -- --run` -> all tests PASS (including `femaleComposite`, `gltfFlatten`, `bvhScheduler`, `quickCard`, `deepDive`, `systemProcesses`, `responsiveLayout`)
  - `npm --prefix apps/web run build` -> `tsc --noEmit && vite build` exit `0`
- [ ] **Step 2: Boot Django (`:8000`) + Vite (`:5173`) daemons and run Live Browser Visual QA**
  Capture and inspect real rendered screenshots of:
  1. Complete Full-Body Female (head-to-toe skeleton + breasts + female pelvis + reproductive organs — verify zero misalignment or double pelvis!)
  2. High-Contrast Amber-Gold Highlighter on a small bone/organ + Crisp Floating Quick-Info Card
  3. Animated Split-Screen Deep-Dive Studio (isolated 3D organ floating on RIGHT half + structured textbook sheet on LEFT half + `← Back to Full Body` restoring full body)
  4. Respiratory Process Slideshow stepping through stages (Nasal Cavity → Trachea → Bronchi → Lungs → Diaphragm) + switching to Cardiovascular / Digestive
  5. Desktop `1440x900`, Compact Laptop `1080x760`, Dark Mode, and Mobile `390x844` with zero console/WebGL/network errors.
- [ ] **Step 3: Update `README.md` & execution ledger `.superpowers/sdd/2026-12-30-atlas-v3/progress.md`**
