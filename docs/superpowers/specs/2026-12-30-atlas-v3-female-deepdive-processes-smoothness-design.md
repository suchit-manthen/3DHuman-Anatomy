# Corpus Atlas v3 — Complete Female Atlas, High-Contrast Highlighting, Quick Card + Deep-Dive Studio, System Process Slideshows & 60 FPS Smoothness

**Status:** Approved by user (Option B selected for Complete Female)  
**Date:** 2026-12-30

## 1. Intent & Goals
Elevate Corpus Atlas from a static 3D atlas into an ultra-smooth, textbook-grade interactive learning studio across five coordinated upgrades:
1. **Complete Full-Body Female Atlas (Option B):** Upgrade Female mode from a floating trunk (264 organs) into a complete head-to-toe anatomical body across all 13 systems (~2,800+ selectable structures) by spatially registering the authentic **NIH HuBMAP HRA Female** organs, wider female pelvis, C1–L6 spine, reproductive system, and simplified mammary/breast anatomy (`CC BY 4.0`) with female-proportioned shared whole-body reference systems (`Z-Anatomy`, `CC BY-SA 4.0`) loaded at runtime without merging license files on disk.
2. **High-Visibility Selection Highlighter:** Replace the subtle teal tint with a vivid luminous **Amber-Gold** highlight (`#ffb81c` / `#ff9500`) + high-strength **x-ray silhouette outline** so even tiny carpals, vertebrae, nerves, or heart valves stand out unmistakably in Light and Dark modes.
3. **Crisp Floating Quick-Info Card + Animated Split-Screen Deep-Dive Studio:**
   - Single-clicking any structure opens a compact floating card with concise textbook takeaways (inspired by *Gray's Anatomy*, *Moore's Clinically Oriented Anatomy*, *Netter's Atlas*, and *TA2*) — short bullet facts, no long paragraphs.
   - Clicking **Deep Dive →** runs a smooth choreographed transition: surrounding structures fade away, the isolated 3D structure glides to float and gently turntable-rotate on the **right half** of the screen (with Pause/Spin control), while a structured textbook study sheet glides in on the **left half** with a **← Back to Full Body** button (`Escape` shortcut) that restores your prior view seamlessly.
4. **Guided System Process Slideshows ("How It Works"):** Add a dedicated step-by-step interactive slideshow mode starting with the **Respiratory System** (Nasal Cavity → Pharynx/Larynx → Trachea → Bronchi → Lungs/Alveoli → Diaphragm) plus **Cardiovascular**, **Digestive**, **Nervous**, **Renal/Urinary**, and **Female Reproductive** systems — highlighting each stage's real 3D organ(s), flying the camera sequentially, dimming surrounding organs, and displaying crisp step physiology with Prev/Next/Auto-Play controls.
5. **Silky-Smooth 60 FPS Performance & Compositor Transitions:** Eliminate current lag via on-demand rendering (`frameloop="demand"`), one-shot baked `<ContactShadows frames={1}>`, adaptive quality during camera drag (temporarily disabling N8AO + dropping DPR while orbiting, snapping crisp on release), paused/throttled hover raycasting during drag, time-sliced non-blocking BVH indexing, 10× vertex simplification of `female/integumentary_female.glb` (`1.05M → ~90k` verts), and compositor-only CSS transitions (`@starting-style`, `prefers-reduced-motion` compliant).

## 2. Approaches Considered (Female Atlas)
- **Option A (Pure `CC BY 4.0` Visible Human Female — Rejected):** Full 143-bone BoneHub skeleton + NIH HRA v1.10 organs. 100% female-derived, but omits muscular, articular, and peripheral nervous layers since no open `CC BY 4.0` full female muscular/nerve segmentation exists.
- **Option B (Complete Full-Body Female across ALL 13 Systems — Selected):** Combines authentic NIH HRA Female pelvis, C1–L6 spine, reproductive system, mammary/breast meshes, and trunk viscera (`CC BY 4.0`) spatially registered at runtime (`scale=0.975, offset=[0.008, 0.791, 0.080]`) with female-proportioned shared whole-body systems (`scale=0.955`, `Z-Anatomy CC BY-SA 4.0`), excluding duplicate male pelvis/spine and all male reproductive structures. Preserves strict on-disk license separation and displays truthful per-structure provenance badges.

## 3. Global Constraints
- **100% Free & Open:** Zero paywalls, zero external runtime CDNs for models/decoders.
- **Strict On-Disk License Separation:** Never merge `CC BY-SA 4.0` files into `public/models/female/` (`CC BY 4.0`); compose Option B exclusively at runtime in Three.js with explicit per-structure credit/license badges and LicensesView documentation.
- **Accessibility & Modern Web Standards:** Follow WCAG 2.2 AA (keyboard `Escape` to exit Deep Dive/Slideshow, programmatic focus routing after view transitions, visible Pause/Play button on rotating Deep-Dive turntable and auto-playing slideshows without conflicting `aria-pressed`, proper per-rule `prefers-reduced-motion` handling instead of global `0.01ms` resets).
- **Zero Duplicate Organs in Female Mode:** Exclude male spine/sacrum/coccyx/hip bones when loading shared skull/ribcage/limbs alongside NIH HRA Female pelvis & C1–L6 spine; exclude 100% of male reproductive structures.

## 4. Non-Goals
- Real-time skeletal muscle deformation/breathing mesh morphing (slideshows teach physiology step-by-step via organ focus, highlights, and micro-insets as requested).
- Commercial/proprietary anatomical asset imports.
