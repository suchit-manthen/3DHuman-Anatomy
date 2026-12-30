# SDD ledger — plan: docs/superpowers/plans/2026-12-30-atlas-v3-female-deepdive-processes-smoothness.md

## Completed Tasks & Verified Evidence
- **Task 1 (Complete Female Option-B Composite Atlas):**
  - Created `pipeline/scripts/optimize_female_skin.mjs` (shrunk `female/integumentary_female.glb` from 2,132.7 KB to 1,256.8 KB while keeping all 16 breast/mammary/areola/nipple meshes intact and strictly `CC BY 4.0`).
  - Created `apps/web/src/scene/femaleComposite.ts` using exact landmark registration (`FEMALE_HRA_SCALE=0.975`, `FEMALE_HRA_OFFSET=[0.008, 0.791, 0.08]`, `FEMALE_SHARED_SCALE=0.955`), assembling 3,621 selectable Female structures across all 13 systems while excluding male reproductive organs and duplicate male spine/pelvis bones.
  - Ruling: Used `FEMALE_NATIVE_ONLY_SYSTEMS = ["reproductive", "integumentary", "renal"]` + dual `skeletal` (authentic NIH HRA wider female pelvis + C1–L6 spine joined seamlessly to shared skull/ribs/limbs) + full-body shared heart/vessels, digestive, respiratory, nervous, muscular, articular, endocrine, lymphatic, regional — because `female/cardiovascular_female.glb` only contained abdominal mesenteric/uterine vessels without heart chambers or limb vessels. Cost if wrong: shared limb/heart/digestive vessels carry `CC-BY-SA-4.0` attribution (transparently displayed per organ and in Licenses).
  - `femaleComposite.test.ts` RED → GREEN (3/3 PASS); `validate_bundles.test.mjs` 4/4 PASS.
- **Task 2 (High-Visibility Amber-Gold Selection Highlighter & X-Ray Outline):**
  - Upgraded `getSelectionHighlightMaterial()` in `materials.ts` to luminous amber-gold (`#ffc233` tint, `#ffb81c` emissive intensity `0.92`, hover `0.44`) preserving tissue bump maps, paired with `xRay={true}` gold `<Outline>` (`edgeStrength={5.5}`) in `PostProcessingEffects.tsx`.
  - `gltfFlatten.test.ts` RED → GREEN (4/4 PASS).
- **Task 3 (60 FPS On-Demand Engine, Idle-Chunked BVH & Compositor Motion):**
  - Added `scheduleIdleBvhBuild()` in `bvhPicking.ts`, switched `AnatomyViewport.tsx` to `frameloop="demand"`, baked `<ContactShadows frames={1}>`, added drag-time adaptive quality (`dpr=1`, N8AO paused during active orbit, restored 180ms after release), throttled hover raycasts (`33ms`, paused during drag), and replaced global `0.01ms` CSS reset with `@starting-style` compositor transitions and per-rule `prefers-reduced-motion` per Modern Web Guidance.
  - `bvhScheduler.test.ts` RED → GREEN (1/1 PASS).
- **Task 4 (Crisp Textbook Knowledge Base & Floating Quick-Info Card):**
  - Created `textbookFacts.ts` (curated concise textbook specs grounded in Gray's Anatomy, Moore's Clinically Oriented Anatomy, Netter's Atlas, and TA2 + short structured generator for all 3,742 structures) and `QuickStructureCard.tsx`.
  - `quickCard.test.tsx` RED → GREEN (2/2 PASS).
- **Task 5 (Animated Split-Screen Deep-Dive Studio):**
  - Created `DeepDiveStudio.tsx` (left-half structured study sheet with `← Back to Full Body`, `Pause Rotation`/`Auto-Rotate`, programmatic focus routing, and `Escape` handler) + camera right-half `setViewOffset` floating turntable choreography + full state restoration in `useAnatomyStore.ts` & `AnatomyViewport.tsx`.
  - `deepDive.test.tsx` RED → GREEN (1/1 PASS).
- **Task 6 (Interactive System Process Slideshows):**
  - Created `systemProcesses.ts` (Respiratory 6 stages + Cardiovascular 6 + Digestive 6 + Nervous 5 + Urinary 4 + Female Reproductive 4, all verified against real Male & Female manifests) and `ProcessSlideshow.tsx` + top-nav `Processes` trigger + smooth glass ghosting around highlighted organs.
  - `systemProcesses.test.ts` RED → GREEN (3/3 PASS).
- **Task 7 (Full Verification & Live Browser Visual QA):**
  - Verified live rendered screenshots of Complete Full-Body Female (3,621 structures), Amber-Gold Trachea highlight + Quick-Info Card, Split-Screen Deep-Dive Studio (Trachea floating on right half + study sheet on left half + clean Back restore), Respiratory Process Slideshow + Cardiovascular switch, and Dark Mode Compact Laptop `1080x760` with 0 console/WebGL/network errors.
  - Post-screenshot polish applied: switched ghosted surrounding anatomy from stippled `alphaHash` to smooth translucent glass (`opacity: 0.11`, `transparent: true`) and cleaned up micro-inset button labels (`Alveolus View`, `Capillary View`, `Nephron View`).
