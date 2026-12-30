# SDD ledger — plan: docs/superpowers/plans/2026-12-30-real-3d-anatomy-overhaul.md

## Setup
- No git repository initialized in workspace (`NO_GIT_REPO`); tracking progress, rulings, and verification evidence directly in this ledger.
- Plan executed end-to-end across Tasks 1–7 plus post-screenshot visual polish pass.

## Completed Tasks & Fresh Verification Evidence
- **Tasks 1 & 2 — Real 3D Male & Female GLB Assets & Unified Catalog:**
  - Downloaded 40.04 MB of real Draco-compressed anatomical GLBs into strictly license-separated folders:
    - `apps/web/public/models/male/` (`CC BY-SA 4.0`, Z-Anatomy / BodyParts3D): 12 per-system GLBs, **3,478 real organs** (incl. `skeletal_male.glb` with 335 bones & 436,717 vertices; `muscular_male.glb` with 1,110 muscles).
    - `apps/web/public/models/female/` (`CC BY 4.0`, NIH HuBMAP HRA v1.5 Visible Human Female): 7 per-system GLBs, **264 real trunk/organ/pelvis/breast structures** (incl. documented `vertebra_l6` donor variant and embedded `FMA:`/`UBERON:` ontology IDs).
  - Self-hosted Draco WASM decoders installed in `apps/web/public/decoders/draco/`; verbatim upstream `LICENSE` and `NOTICE` preserved in `apps/web/public/models/`.
  - `node pipeline/scripts/generate_catalog.mjs` -> `1,948` concepts, `3,742` instances, `10` quizzes in `apps/api/anatomy/seed_catalog.json`.
  - `node --test pipeline/tests/validate_bundles.test.mjs` -> **4/4 PASS**.
- **Task 3 — Procedural Body Deleted + Real GLB Loader & BVH Engine:**
  - Deleted `apps/web/src/scene/proceduralBody.ts`.
  - Built `gltfLoader.ts` (`flattenGltfScene`, `normalizeNodeKey`, progressive `loadSystemBundle`), `bvhPicking.ts` (`three-mesh-bvh`), and `materials.ts` (25+ biological PBR tissue materials, investing fascia separation, non-destructive `getSelectionHighlightMaterial`).
- **Task 4 — Studio Lighting, N8AO, Outline, Orientation Cube & SVG Leader Lines:**
  - Rewrote `AnatomyViewport.tsx` (`RoomEnvironment` PMREM studio IBL, soft `ContactShadows`, zero plastic disc, full skull-to-feet framing, axial/sagittal/coronal clipping).
  - Added `PostProcessingEffects.tsx` (`EffectComposer`, `N8AO`, `Outline`, `ToneMapping`), `OrientationGizmo.tsx` (`renderPriority={2}` above `EffectComposer`), and `LeaderLineLabels.tsx`.
- **Task 5 — Django Scale Backend & Re-Seed:**
  - Updated `apps/api/anatomy/api.py` (paginated `/api/v1/structures` + two-pass fast search) and `seed_anatomy.py` (bulk ingest).
  - `apps/api/.venv/Scripts/python.exe apps/api/manage.py test anatomy --verbosity 2` -> **3/3 PASS**.
  - `apps/api/.venv/Scripts/python.exe apps/api/manage.py seed_anatomy` -> Seeded `1,948` concepts and `3,742` instances into `apps/api/db.sqlite3`.
- **Task 6 — Clinical UI, Responsive Laptop Breakpoint (`>= 1024px`), Dark Mode & Toolbar Polish:**
  - Fixed compact laptop `1024–1279px` layout so both Systems and Inspector rails stay open by default.
  - Added `QuickSystemRail.tsx`, `ViewportBreadcrumbs.tsx`, `api/client.ts`, `[Muscles Only | + Investing Fascia]` toggle, crisp Dark Mode active pill contrast, and zero-overflow compact bottom dock.
  - `npm --prefix apps/web test -- --run` -> **5/5 PASS** (`gltfFlatten.test.ts` 4/4, `responsiveLayout.test.tsx` 1/1).
  - `npm --prefix apps/web run build` -> `tsc --noEmit && vite build` exited `0`.
- **Task 7 — Live Browser Visual & Interactive Verification (`http://127.0.0.1:5173/`):**
  - Verified Male default skull-to-feet framing, 3D Orientation Cube, search (`femur`), non-destructive selection + 2D SVG leader-line labels, Muscular system (1,110 real crimson striated muscles without opaque fascia shell), Dark Mode contrast, Female NIH HRA Trunk (`Lumbar vertebra, L6` amber donor callout + `UBERON:0000002` badge on `Cervix of uterus`), Compact Laptop `1080x760` dual-panel + Axial slice with zero dock overflow, `Learn` quiz bank, `Licenses` attribution view, and Mobile `390x844` canvas-first bottom sheet.
  - Zero console/WebGL errors and zero failed network requests observed.

## Rulings
- **Task 1/2 Asset Source Ruling:** Sourced pre-exported Draco-compressed GLBs for Male (3,478 Z-Anatomy organs, `CC BY-SA 4.0`) and Female (264 NIH HRA v1.5 organs, `CC BY 4.0`) into strictly separated `public/models/male/` and `public/models/female/` directories with verbatim `LICENSE` and `NOTICE` preserved — avoids `CC BY-SA` contamination of `CC BY 4.0` meshes and removes any local Blender dependency. Transparently disclosed in UI and Licenses tab that the Female atlas is the NIH HRA Trunk/Organ/Breast Atlas (264 structures, no cranium/limbs).
- **Task 7 Visual Polish Ruling (Muscular Investing Fascia):** Classified the 22 outer body-enclosing investing fascia sleeves inside `muscular_male.glb` (e.g., `Fascia lata`, `Pectoral fascia`, `Brachial fascia`) under a dedicated translucent `fascia` material hidden by default behind a `[Muscles Only | + Investing Fascia]` toggle (while keeping `Tensor fasciae latae` classified as `muscle` and auto-revealing any fascia mesh when searched/selected), so toggling Muscular ON immediately exposes striated musculature.
