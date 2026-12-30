# Interactive 3D Human Anatomy Learning Platform — Comprehensive Product & Technical Development Plan

> **Document Status:** Planning Specification v1.1 (Updated with Stakeholder Decisions)  
> **Research Date:** 2026-12-29 (Updated 2026-12-30)  
> **Locked Product Decisions:** **100% Free Application** · **Open-Source License Posture** (MIT app code + `CC BY-SA 4.0` / `CC BY 4.0` assets & copy, zero DRM) · **Both Male AND Female Bodies Required in MVP**  
> **Scope:** Research, feasibility analysis, architectural decisions, asset strategy, UX/UI specification, and implementation roadmap. **No code, dependencies, or project scaffolding have been created.**  
> **Intended Audience:** Product owner, technical lead, 3D pipeline engineer, medical content reviewer, and downstream implementation agents.

---

## Executive Summary & Key Strategic Findings

Building a professional, browser-based interactive 3D human anatomy learning platform is **technically feasible**, provided the project treats **3D asset sourcing, legal licensing provenance, and browser memory/rendering architecture** as primary engineering constraints rather than afterthoughts.

Five verified findings shape every architectural recommendation in this document:

1. **No single free, open-license dataset delivers complete male + female, gross + microscopic human anatomy at commercial quality.**
   - **Z-Anatomy** (derived from BodyParts3D) is the strongest open-source macroscopic starting point (~3,400–4,900 named structures across major systems), **but** it has three hard limits: (a) the full multi-system model is adult male, with only a partial female pelvic/reproductive subset (~260–300 structures lacking full muscular/nervous systems); (b) **microscopic structures** (capillaries, epidermal strata, nephrons, lymph plexuses, endocrine histology) are absent or envelope-only; and (c) **ShareAlike (`CC BY-SA 4.0`)** applies to the GitHub/derivative asset ecosystem (despite a conflicting `CC BY 4.0` tag on its 2021 Zenodo v1.0 record — see Section 3.3).
   - **Human Reference Atlas (HuBMAP)** provides `CC BY 4.0` GLB organs for **both** male and female subjects (65 organs / 1,215+ structures in v2.0, expanded to 71+ in v2.2), ideal for supplementing visceral and female organ coverage, **not** as a standalone whole-body musculoskeletal/neurovascular atlas.
2. **Locked Open-Source Legal Posture (Chosen as the Safest & Simplest Default for a 100% Free App):**
   - **Application Source Code (`apps/web`, `apps/api`, `pipeline/`):** **MIT License**.
   - **3D Assets & Adapted Meshes (Z-Anatomy derivatives + Wikipedia-seeded text):** **`CC BY-SA 4.0`**, loaded dynamically at runtime with **zero DRM**, full upstream attribution, and direct public derivative downloads at `/licenses`.
   - **Original Authored Content & Quiz Banks:** **`CC BY 4.0`** (maximally reusable, no ShareAlike friction).
   - **Terminologia Anatomica 2 (TA2):** `CC BY-ND 4.0` (individual terms are public domain; never bundle/redistribute modified TA2 database files without FIPAT permission).
   - **OpenStax *Anatomy & Physiology 2e*** (`CC BY-NC-SA 4.0`) is *technically* permissible for a strictly non-commercial app, **but** we still recommend preferring `CC BY 4.0` (e.g., OpenStax 1st ed. 2013 or original prose) so the free project isn't locked out of future non-profit sponsorships, grants, or sustainable funding. **StatPearls** (`CC BY-NC-ND 4.0`) remains **blocked** (link-out only) because `-ND` prohibits creating flashcards/summaries even for free apps.
3. **Browser-based WebGL rendering requires explicit architectural mitigation for iOS Safari memory and nested transparency.**
   - iOS Safari enforces roughly **256–350 MB** WebGL/canvas memory ceilings on typical devices (newer hardware up to ~500 MB) before **silently terminating and reloading the tab**. A single uncompressed 4096×4096 RGBA texture consumes 64 MB VRAM.
   - Rendering Z-Anatomy's raw combined geometry (~24.1M triangles on Sketchfab) directly in a browser is unviable. A mandatory offline **Blender → decimation → `gltf-transform` → Meshopt + KTX2** pipeline splitting assets into **per-system lazy-loaded GLBs** is required.
4. **The proposed technology stack is largely sound, with three high-leverage refinements.**
   - Keep **React + TypeScript**, **Three.js + React Three Fiber (R3F v9 on WebGL 2)**, **Tailwind CSS v4**, **PostgreSQL (with `pg_trgm` + FTS)**, and **GLB/glTF**.
   - **Refine #1:** Prefer **Django Ninja** over Django REST Framework (DRF) for new API development — keeping Django's ORM, migrations, Admin, auth, and native `pg_trgm` support while gaining Pydantic validation, lower boilerplate, and OpenAPI generation (DRF remains viable if the team strictly standardizes on it).
   - **Refine #2:** Use **Meshopt (`EXT_meshopt_compression`)** over Draco as the primary geometry codec (20–30 KB WASM decoder, ~3–6× faster mobile decode, compresses morphs/animations) paired with Brotli/Gzip CDN delivery and **Cloudflare R2** (zero egress fees) for GLB hosting.
   - **Refine #3:** Use a **static-first CDN bundle** (pre-built JSON catalog + GLBs) for an early Phase 1 viewer spike, introducing the Django + PostgreSQL backend in Phase 2 when search, content curation, quizzes, user progress, and SRS persistence go live.
5. **Phase 0 (Asset & Export Spike — 3–4 weeks) is a mandatory go/no-go gate** before full frontend or backend investment. Because **both Male AND Female bodies are required in MVP** inside a **100% free** budget, Phase 0 must prove both (a) automated Z-Anatomy Blender-to-GLB extraction (curves, `extras.structure_key`, decimation) AND (b) **hybrid Female skeleton + organ + lower-limb muscle coordinate registration** combining Z-Anatomy female subset, **HuBMAP HRA v2.2 (`CC BY 4.0`)**, **BoneHub VHF (`CC BY 4.0`, 143 bones incl. donor L6 variant)**, and **University of Denver / SimTK VHF (`CC BY 4.0`, 76 lower-extremity muscles)**.

---

### Document Evidence Legend

Throughout this plan, every significant claim is tagged or categorized explicitly:

- **[VERIFIED]** — Confirmed directly via primary documentation, official license pages, repositories, or published benchmarks during research on 2026-12-29.
- **[ASSUMPTION]** — Engineering estimate, sizing heuristic, or product default chosen where the brief left options open; must be validated during Phase 0 or stakeholder review.
- **[OPEN QUESTION]** — Unresolved technical, legal, medical, or business decision requiring explicit stakeholder sign-off or legal counsel before implementation locks in.

---

## Table of Contents

1. [Product Vision & Functional Requirements](#1-product-vision--functional-requirements)
2. [Competitive Landscape: Existing Anatomy Platforms](#2-competitive-landscape-existing-anatomy-platforms)
3. [3D Anatomical Assets, Datasets & Licensing Research](#3-3d-anatomical-assets-datasets--licensing-research)
4. [Technology Stack Evaluation & Recommendations](#4-technology-stack-evaluation--recommendations)
5. [Proposed Application Architecture](#5-proposed-application-architecture)
6. [Database Schema & Anatomical Data Organization](#6-database-schema--anatomical-data-organization)
7. [UI/UX Architecture & User Interaction Flows](#7-uiux-architecture--user-interaction-flows)
8. [Desktop, Tablet & Mobile Experience Specification](#8-desktop-tablet--mobile-experience-specification)
9. [3D Rendering, Asset Pipeline & Interaction Strategy](#9-3d-rendering-asset-pipeline--interaction-strategy)
10. [Performance, Scalability, Accessibility & Compliance](#10-performance-scalability-accessibility--compliance)
11. [Development Roadmap & Stage Gates](#11-development-roadmap--stage-gates)
12. [Technical, Legal & Content Risk Register](#12-technical-legal--content-risk-register)
13. [MVP Scope vs. Post-MVP Feature Tiers](#13-mvp-scope-vs-post-mvp-feature-tiers)
14. [Evidence Matrix & Open Research Questions](#14-evidence-matrix--open-research-questions)
15. [Appendix A: Developer Handoff Blueprint](#appendix-a-developer-handoff-blueprint)
16. [References & Primary Sources](#references--primary-sources)

---

## 1. Product Vision & Functional Requirements

### 1.1 Product Vision

A precision-focused, web-native **3D human anatomy workbench** where the virtual human body occupies the visual center of every workflow. Unlike textbook-first websites that bolt a tiny 3D widget onto an article, or consumer apps built like marketing pages, this platform behaves like clinical reference instrumentation: fast to load, calm in appearance, spatially trustworthy, anatomically disciplined, and built for active recall rather than passive browsing.

### 1.2 Core Value Proposition

| Dimension | Traditional Textbook / 2D Wiki | Commercial 3D Suites | This Platform |
| :--- | :--- | :--- | :--- |
| Spatial understanding | Flat, fixed-angle illustrations | Strong 3D, often gated behind \$35–\$199+/yr paywalls | Zero-install web 3D with fluid layer dissection |
| Cross-system relationships | Fragmented across chapters | Deep, sometimes cluttered UI | Calm, keyboard- and touch-friendly isolation & transparency |
| Clinical & exam readiness | High-yield text, no spatial pin quizzes | Strong in top-tier apps (Elsevier/VB) | Integrated spatial pin identification + FSRS retention scheduling |
| Accessibility & openness | Screen-reader friendly text | Uneven (strong in VB/Primal; weak in consumer apps) | WCAG 2.2 AA dual-DOM navigation synced to the 3D scene |

### 1.3 Target Personas & Jobs-to-be-Done

1. **Pre-Clinical Medical Student (M1–M2)** — Preparing for gross anatomy practicals ("bell-ringer" exams) and board-style clinical correlations. *Needs:* exact nomenclature (English + Latin synonyms), anatomical relations, arterial supply/venous drainage/innervation, nerve lesion correlations, fast pin-quiz drills, keyboard efficiency.
2. **Nursing & Allied Health Student (BSN, PT, OT, PA)** — Learning functional musculoskeletal mechanics, surface landmarks, organ systems, and clinical relevance without getting buried in surgical minutiae. *Needs:* clear layer progression from superficial to deep, plain-language function summaries, regional presets, mobile study sessions during commutes.
3. **Undergraduate Biology Student** — Building foundational systemic comprehension across the 11 major body systems. *Needs:* guided system-by-system tours, clean progressive complexity (Foundational → Intermediate → Advanced difficulty modes), low-friction glossary search.
4. **Educator / Curious Self-Learner** — Presenting spatial relationships on a projector/tablet or exploring anatomy without institutional logins. *Needs:* shareable deep-link views (`?system=skeletal&focus=fma_9611&hidden=...`), instant zero-account exploration, clean high-contrast display mode.

### 1.4 Product Goals, Non-Goals & Anti-Goals

**Goals**
- Zero-install web exploration of a segmented, multi-system 3D human body with individual structure selection, isolation, fading, hiding, and reset.
- Layer-by-layer inspection from external integumentary envelope through superficial/deep musculature, vasculature, nerves, organs, and skeleton.
- Accurate, structured educational records tied to standard biomedical ontology IDs (`FMA`, `UBERON`, and public-domain anatomical terminology names).
- Active learning via spatial identification quizzes, labeling exercises, multiple-choice assessments, and progressive difficulty levels.
- Purpose-built desktop and mobile interaction models (not a scaled-down desktop layout).

**Explicit Non-Goals (Out of Scope for Initial Product Line)**
- Not a diagnostic medical device, surgical navigation aid, or clinical decision-support system (explicit disclaimer required).
- Not an EHR/patient-data platform (no Protected Health Information / PHI ingestion or storage).
- Not a real-time cadaveric voxel dissection simulator or full biomechanical physics/FEM solver.
- Not a microscopic whole-body capillary/cellular 3D model (capillaries and histological layers are microscopic; addressed explicitly in Section 3.4 via curated **supplementary micro-anatomy inset diagrams/models** in future phases rather than pretending macro meshes contain capillaries).

**Anti-Goals (Failure Conditions Even If Technically Working)**
- Generic SaaS landing-page aesthetics (hero gradients, glowing purple blobs, glassmorphism panels obscuring the body, repetitive card grids).
- Showing unverified AI-generated medical claims without provenance or editorial review status.
- Silently crashing iOS Safari tabs or stalling desktop browsers on >50 MB monolithic initial downloads.
- Shipping a legal/licensing violation (e.g., proprietary DRM over `CC BY-SA` meshes, embedding `CC BY-NC-ND` StatPearls text, or redistributing modified `TA2` files without permission).

### 1.5 Functional Requirements Matrix

Priority notation: **P0** = MVP Mandatory, **P1** = V1.5, **P2** = V2+, **P3** = Long-term / Future.

| ID | Domain | Requirement | Priority | Acceptance Anchor |
| :--- | :--- | :--- | :--- | :--- |
| FR-01 | 3D Viewer | 360° orbit, smooth zoom, pan, damping, camera reset, standard anatomical view presets (Anterior, Posterior, Lateral L/R, Superior, Inferior) | P0 | Pointer, touch, keyboard, and button controls all work without deadlocks |
| FR-02 | System Nav | Toggle visibility, opacity, and solo/isolate mode for the 11 systems (skeletal, muscular, circulatory [arterial/venous], nervous, respiratory, digestive, urinary, reproductive, endocrine, lymphatic, integumentary) | P0 (core systems first; see §13) | Toggle updates render state in <16 ms (no scene reload) |
| FR-03 | Selection | Click/tap any visible 3D structure to select it, highlight it visually, and distinguish paired Left/Right structures | P0 | Returns canonical structure ID; ignores hidden/faded-out meshes during picking |
| FR-04 | Structure Ops | Hide, reveal, isolate (hide others or ghost others), fade/xray (adjust opacity), "peel" outermost hit structure, undo/redo visibility history, reset view | P0 | Stack-based undo/redo (≥20 steps); single-key shortcuts (`H`, `I`, `X`, `R`) |
| FR-05 | Layer Exploration | Ordered anatomical depth slider / discrete layer steps (Skin → Superficial Fascia/Vessels → Superficial Muscle → Deep Muscle → Viscera/Deep Vessels & Nerves → Skeleton) | P0 | Smoothly reveals deeper systems; works globally or within active region |
| FR-06 | Info Panel | Displays canonical name, Latin/TA synonym, system & region classification, anatomical location, concise description, primary function, related structures (clickable jump-links), clinical note, ontology ID, and **content license/review badge** | P0 | Every clickable related structure focuses/highlights in 3D |
| FR-07 | Search | Fuzzy search across English name, Latin name, common synonyms, and abbreviations; selecting a result loads its system GLB if needed, isolates/reveals it if hidden, flies camera to it, highlights it, and opens Info Panel | P0 | <150 ms API/index response; handles typos (e.g., `sternocladomastoid`) |
| FR-08 | Learning Mode | Spatial "Click the structure" pin quizzes, "Name the highlighted structure" identification, MCQ clinical/function quizzes, and 3 difficulty levels (Foundational, Intermediate, Advanced) | P0 (core ID + MCQ) / P1 (labeling & SRS) | Server-graded or validated quiz attempt logs; immediate explanation feedback |
| FR-09 | Spaced Repetition | FSRS-scheduled review queue (`Again/Hard/Good/Easy`) per structure and quiz item | P1 | Persists stability, difficulty, and due date per authenticated user |
| FR-10 | Shareable Views | URL query-encoded camera target, visible systems, hidden/faded IDs, and selected structure | P0 | Copying URL reproduces exact view state in a fresh session |
| FR-11 | Cross-Section | Interactive axial, sagittal, and coronal clipping planes with live slider | P1 | Single GPU clipping plane set; optional stencil cap in P2 |
| FR-12 | Anatomical Labels | 2D screen-projected pin callouts toggled by density/zoom level (not cluttered 3D bitmap soup) | P1 | Automatic collision avoidance; max visible cap per viewport |
| FR-13 | Male / Female Toggle | Switch between **Male** and **Female** reference bodies (full gross systems on Male; **hybrid multi-source Female assembly** with explicit per-structure provenance badges & donor-variant notes — see §3.5) | **P0 (Locked MVP)** | Preserves camera/system context when switching; discloses adapted upper-body structures honestly |
| FR-14 | Micro-Anatomy Insets | Interactive 2D/3D cutaway modules for capillaries, skin strata, nephron, alveolus, lymph node, endocrine histology | P2 | Launched from parent macro structure panel ("Explore Microscopic View") |
| FR-15 | Responsive UX | Dedicated desktop (3-zone workbench) and mobile (canvas-first + bottom sheet + thumb controls) experiences | P0 | Tested on 360px phone, 768px tablet, and ≥1280px desktop viewports |
| FR-16 | Accessibility | Keyboard structure browser, focus-synced camera, non-drag rotate/zoom controls, `aria-live` state announcements, `prefers-reduced-motion` | P0 | Audited against WCAG 2.2 AA checklist |
| FR-17 | Educator / LMS | Custom study decks, saved views/tours, LTI 1.3 classroom embeds, cohort progress dashboard | P3 | Multi-tenant institutional licensing model |

### 1.6 Special Note on the Brief's Listed Structures

The project vision explicitly calls out exploring **"arteries, veins and capillaries"** and **"skin, tissues and anatomical layers"**. Engineering and product must be transparent about physical scale:

- **Gross anatomical 3D meshes** cover named bones, joints/ligaments/tendons (varying by atlas completeness), major skeletal muscles, internal organs, macroscopic arteries and veins down to named regional branches, brain/spinal cord/major peripheral nerves, major lymphatic trunks/nodes, major endocrine glands, and a surface **skin envelope**.
- **Capillaries (5–10 µm diameter)** and **cellular tissue/epidermal strata** cannot be truthfully represented as selectable geometry in a whole-body WebGL atlas. **[DECISION]:** Represent macro vessels/skin in the whole-body 3D viewer, and explicitly mark microscopic layers (capillary beds, epidermis/dermis/hypodermis cross-section, histology) as **dedicated zoomed-in "Micro-Anatomy Companion" modules** (vector/SVG interactive cross-sections in P1/P2; optional standalone small GLB dioramas in P2/P3). Never fake capillary geometry or mislabel arterioles as capillaries.

---

## 2. Competitive Landscape: Existing Anatomy Platforms

Pricing, features, and positioning below reflect publicly documented data verified as of 2026-12-29 **[VERIFIED]**. Institutional pricing varies by contract and FTE count.

### 2.1 Detailed Competitor Comparison

| Platform | Primary Audience & Pricing | Platforms | 3D Asset & Scope Highlights | Key Strengths | Key Weaknesses / Gaps |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Complete Anatomy** (Elsevier / 3D4Medical) | Med/health students, pros, institutions. Student ~\$39.99 yr 1 (renews ~\$74.99/yr); Pro ~\$99.99/yr; Enterprise custom. | Web, iOS, Android, macOS, Windows | Male & female gross models, 12 systems, Living Heart, microscopic models, CT/MRI/X-ray/angiography pairing, diverse skin tones. | Best-in-class visual fidelity, Nerve/Blood tracers, Muscle Motion, virtual cutting/explode, deep clinical videos (>1,500), Gray's-linked references. | High renewal cost; closed proprietary ecosystem; heavy native/streaming apps; steeper learning curve for casual/novice students. |
| **Visible Body Suite** (incl. Human Anatomy Atlas) | Undergrad, nursing, allied health, libraries. Student ~\$34.99/yr; Pro/Classroom ~\$199/yr; Institutional quotes. | Web Suite, iOS, Android | 24,000+ visual assets across gross M/F, microanatomy, cross-sections, pathology, histology slides, CT/MRI. | Strong accessibility (screen reader, keyboard nav, captions), multilingual, structured Tours, very broad A&P + biology suite, LMS/IP auth. | Subscription fatigue (legacy one-time buyers dissatisfied); heavy browser CPU/RAM & streaming dependency; interface can overwhelm beginners. |
| **BioDigital Human** | Med ed, pharma, digital health embeds. Free consumer tier (**10 model views/mo**, 5 saved); School & Enterprise custom quotes. Personal Plus retired. | Cloud Web, iOS/Android SDK, Viewer API | 8,000+ selectable structures, M/F anatomy, 500+ A&P and disease/treatment models. | Cleanest B2B embeddable Web SDK/API; Human Studio authoring + Quiz Builder; cloud-managed rendering; peer-reviewed clinical content. | Free tier severely capped (10 views/mo); no mid-tier individual plan; high enterprise scaling cost by pageviews/users; restricted low-level shader/geometry control. |
| **Primal Pictures / Anatomy.tv** | University libraries, medical/dental schools, hospitals. FTE-based institutional licensing only. | Web (Anatomy.tv) | Visible Human-derived regional modules, MRI/CT pairing, dental, embryology, biomechanics, diseases & conditions. | Deep clinical/specialist rigor, LMS embeddable widgets, strong WCAG compliance, Anatomical Society-mapped learning outcomes. | Dated, text-heavy UI; rigid 3D feel compared to modern game-engine viewers; financially inaccessible to independent students. |
| **Anatomy Learning** (3D Atlas) | Individual students on budget. Freemium + low-cost mobile/desktop unlock tiers. | iOS, Android, Windows, Mac | Fluid segmented gross anatomy atlas with pins, layers, basic quizzes. | Very responsive real-time 3D UX, portable, affordable, low friction for memorization drills. | Thinner clinical correlations/radiology; lacks deep institutional infrastructure (LMS/EZproxy/formal WCAG audits). |
| **Kenhub** | Medical/health students learning from scratch. Paid subscription (majority of videos/quizzes paywalled). | Web (+ responsive mobile) | Primarily curated 2D atlas illustrations, narrated videos, histology/embryology, plus smart quizzes. | Outstanding pedagogy (step-by-step region tutorials, smart spaced-recall "bell-ringer" quizzing). | Expensive recurring paywall; guided video-centric format lacks open-ended 3D spatial sandbox freedom. |
| **TeachMeAnatomy** | Quick revision for med students & clinicians. Free (ad/sponsor supported). | Web | Concise wiki-like articles, consistent 2D vector diagrams, Clinical Relevance boxes, basic 3D modules. | Fastest zero-friction lookup before wards/lectures; sharp clinical relevance callouts. | Mostly 2D passive reading; weak spatial 3D exploration and no deep adaptive quizzing engine. |
| **Z-Anatomy Web** (`z-anatomy.com`) | Open-source/blender learners, artists, self-learners. **100% Free** (CC BY-SA). | Web & Blender template | Open-source gross anatomy atlas derived from BodyParts3D (thousands of named structures). | Free, unpaywalled, deep structural detail, open modifiable source. | Sparse/technical UI; no structured curriculum, quizzes, or progress tracking; heavy browser load/mobile lag; inconsistent clinical text. |

### 2.2 Strategic White Space & Differentiation Opportunity

No competitor currently hits all four of these simultaneously:
1. **Modern, zero-install, fast mobile-and-desktop Web 3D** (matching Anatomy Learning's fluidity in the browser, unlike Primal Pictures' rigid feel or Z-Anatomy's heavy browser stalls).
2. **Guided pedagogy + active recall** (combining TeachMeAnatomy's concise clinical clarity and Kenhub's practical pin-quiz rigor inside a live 3D scene).
3. **Genuine WCAG 2.2 AA accessibility** (matching Visible Body/Primal's institutional bar with a synchronized semantic DOM tree and non-drag controls).
4. **Accessible pricing / open-friendly foundation** (bridging the gap created by BioDigital retiring Personal Plus and Complete Anatomy's \$75–\$100/yr renewals).

**Design Takeaway:** Beat competitors on *clarity, speed, active recall, clinical conciseness, and mobile UX* — do **not** try to beat Complete Anatomy on 1,500 clinical videos or beating heart simulations in V1.

---

## 3. 3D Anatomical Assets, Datasets & Licensing Research

This is the **single highest-risk dependency** of the entire project. Every statement below distinguishes verified facts from licensing caveats and technical gaps.

### 3.1 Comprehensive Dataset Evaluation Matrix

| Dataset / Source | Whole-Body Coverage? | Individual Selection? | Transparent Layers / Isolation? | Native Formats | Approx. Scale / Quality | License & Commercial Use | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Z-Anatomy** (`Z-Anatomy/Models-of-human-anatomy`, `LluisV/Z-Anatomy`) | **Yes — Male** (11–12 gross systems). **Partial Female** (trunk/pelvic/reproductive ~260–300 items; lacks full female muscular & nervous systems). | **Yes.** ~3,400–4,900 distinct named objects/meshes (varies by build/audit). | **Yes** (after flattening parent hierarchies & baking curves to meshes). | `.blend` application template (Blender 4.x compatible), Unity project (`LluisV`), Zenodo zip. | Zip ~130 MB (Zenodo v1.0) to ~255 MB (newer releases); raw Sketchfab combined mesh ~12.4M verts / **24.1M tris**. High gross detail; **no capillaries/micro-histology**. | **GitHub/Ecosystem: `CC BY-SA 4.0`** (commercial allowed w/ attribution + ShareAlike!). **Discrepancy:** Zenodo v1.0 (`10.5281/zenodo.4953712`) metadata tags `CC BY 4.0` — **do NOT rely on `CC BY 4.0` without formal legal audit** (see §3.3). | **Recommended Primary Baseline (with optimization & legal hygiene)** |
| **BodyParts3D** (DBCLS / NBDC, Japan — "TARO") | **Yes — Adult Male ONLY.** No female body. | **Yes.** v4.0 Is-A archive >2,200 element meshes (~1,651 concepts); Part-Of archive 1,258 meshes. | **Yes**, individual `FJxxxx.obj` files mapped to FMA IDs. | Plain-text Wavefront `.obj` in ZIP (`_99` = 99% reduction, ~62 MB; `_95` v3.0 = ~521 MB, ~5× tris; raw 15–18M+ tris). | Anatomically grounded MRI voxel origin ("TARO"); older aesthetic/topology, overlapping skin/muscle artifacts in some releases, plain-text OBJ is verbose. | **Updated DBCLS Archive: `CC BY 4.0`**. Legacy v3.0 / older tools: **`CC BY-SA 2.1 JP`**. Always verify archive version downloaded & its exact LICENSE notice. | **Best Fallback / Clean `CC BY 4.0` Provenance Source** (lower visual polish than Z-Anatomy; requires re-topology/styling) |
| **HuBMAP Human Reference Atlas (HRA)** (`ccf-3d-reference-object-library`) | **Partial** (organ library + united M/F reference shells; **not** full musculoskeletal/PNS). | **Yes.** v2.0 (Dec 2023): **65 organs / 1,215+ sub-structures**; expanded to **71+ objects** in v2.2. | **Yes**, nested sub-structures in GLB ready for Babylon/Three.js. | **Binary `.glb`** (web-native!). | Built from NLM VHM (38yo male) & VHF (59yo female). Expert-reviewed; clean ontology crosswalks (UBERON, FMA, ASCT+B). | **`CC BY 4.0`** — permissive, commercial allowed with attribution, no ShareAlike. | **Recommended Secondary Source** (especially for **female organs**, visceral detail, & clean ontology crosswalks) |
| **Open Anatomy Project** (BWH / Harvard SPL) | **No** (regional atlases only: Brain >300 structs, Knee, Liver, Abdomen, Head & Neck, Inner Ear, plus thoracic work). | **Yes** within each regional atlas. | **Yes** (3D Slicer / OABrowser hierarchy JSON + meshes). | `.nrrd` labelmaps, Slicer `.mrml`, exported web meshes + JSON hierarchies. | Clinical MRI/CT-derived, peer-reviewed gold-standard regional segmentation (especially SPL/NAC Brain). | Data: **3D Slicer License (Section B)** / liberal open-source (commercial allowed). OABrowser code: **GPL** (do **not** copy GPL code into our MIT frontend). | **Optional Regional Deep-Dive Supplement** (e.g., high-res Brain or Knee module in V2+) |
| **Open3DModel / AnatomyTOOL** (Dutch/Belgian Univ. Consortium) | **Male ("Open 3D Man")** + regional sub-models (skull, brain, limbs, torso, pelvic floor). | **Yes.** | **Yes.** | Source files + web `.glb` viewers. | Curated by European medical school anatomy departments; builds on BodyParts3D & Z-Anatomy. | **`CC BY-SA`** (verify exact version per model page; note educational-focused messaging — confirm SA/commercial clause directly). | **Reference / QA Cross-Check & Selective Sub-Model Supplement** |
| **TotalSegmentator** (Univ. Hospital Basel) | Clinical CT whole-body coverage (1,200–1,900+ patient scans), **117 structures**. | Yes (per-label voxel masks). | Requires marching-cubes / surface extraction + smoothing. | NIfTI voxel masks (`.nii.gz`). | Great for real-world pathology/variation & radiology correlation; **too coarse/noisy** for an artist-grade teaching atlas out of the box. | Main dataset: **`CC BY 4.0`**. Some extension tasks (e.g., appendicular bones, high-res heart) carry **separate commercial restrictions**. | **Not primary 3D atlas**; useful only for V3 radiology/CT-overlay features |
| **Visible Human Project (NLM) + BoneHub** | Raw VHM/VHF cryosections, CT, MRI. BoneHub extracts **whole-body bones** (142 M / **143 F**, incl. **VHF donor's 6th lumbar vertebra variant**!). | Raw VHP: No (images). BoneHub: Yes (bones only). | BoneHub STLs: Yes. | VHP: images/DICOM. BoneHub: STL, NURBS/CAD (IGES/STEP), voxel labels. | High anatomical authenticity; BoneHub is skeletal only. | NLM dropped click-wrap license in **2019** (publicly accessible; cite NLM). BoneHub: **`CC BY 4.0`**. | **Adopted for Female Full-Skeleton Baseline** (`CC BY 4.0`; document L6 variant in UI!) |
| **DU / SimTK Visible Human Musculoskeletal** (Andreassen et al., *Sci Data* 2023) | **Regional (Pelvis → Ankle)** for both **VHF & VHM**: **76 individual muscles**, bones, cartilages, ligaments, fat. | **Yes.** | **Yes.** | Raw/smoothed STL, 3D Slicer NRRD, binary label maps (MHD/TIFF/MATLAB). | Peer-reviewed cryosection segmentation (`doi:10.1038/s41597-022-01905-2`). Lower extremity & pelvis only. | **`CC BY 4.0`** (permits sharing, adaptation, redistribution w/ credit). | **Adopted for Female Lower-Extremity Muscles** (`CC BY 4.0`) |
| **IT'IS Virtual Population ("Ella")** | **Yes — 26yo Female whole-body** (CAD/voxel). | Yes (within Sim4Life). | Proprietary simulation tool only. | Sim4Life CAD/voxel (restricted export). | High-resolution research phantom. | Free for **academic/non-commercial research only**; **restricted from arbitrary public web export/redistribution**. | **Do NOT use** for public web atlas |
| **Visible Korean** (Ajou Univ. et al.) | Male/female & regional datasets. | Via embedded 3D PDFs. | Only inside Adobe 3D PDF reader; raw meshes restricted. | 3D PDF (public); raw data restricted. | High resolution cryosections. | **Non-commercial academic/educational**; raw data redistribution/commercial use requires institutional clearance. | **Do NOT use** for public web product without written agreement |
| **Chinese Visible Human (CVH)** | Male/female datasets. | Not publicly downloadable as raw open meshes. | Proprietary software/viewers. | Restricted institutional formats. | High resolution cryosections. | **Restricted / Proprietary academic access.** | **Do NOT use** |
| **Zygote Media Group** (Commercial Vendor) | **Yes — Complete Male & Female**, high-end commercial anatomy. | **Yes.** All major systems, artist-crafted topology. | **Yes.** Clean production hierarchy, PBR textures. | Maya, 3ds Max, C4D, OBJ, CAD. | Studio-grade aesthetics, anatomically vetted. | **Custom Paid Commercial License** (NOT compatible with a \$0 free-app budget). | **Out of Scope (Paid)** — noted only for reference unless externally grant-funded |

### 3.2 Critical Gaps in Open 3D Anatomy Assets

1. **The Male-Female Asymmetry Gap (Critical — Both Required in MVP):** No single free, open-license dataset contains a complete, unified whole-body female atlas matching Z-Anatomy male's ~3,400–4,900 structures. For a **100% free** product, Zygote (\$ paid) and IT'IS "Ella" (web redistribution restricted) are unavailable. Therefore, our **only viable open-source path** is a **Hybrid Multi-Source Female Assembly** combining:
   - **Z-Anatomy female subset** (`CC BY-SA 4.0`, ~260–300 trunk/pelvic/reproductive structures),
   - **HuBMAP HRA v2.2 Female** (`CC BY 4.0`, GLB visceral & reproductive organs from VHF),
   - **BoneHub Visible Human Female** (`CC BY 4.0`, **143** whole-body bones — *important accuracy note: VHF donor has an anatomical variant **6th lumbar vertebra (L6)**; label this explicitly in UI!*),
   - **DU / SimTK VHF** (`CC BY 4.0`, **76** individual lower-extremity/pelvic muscles, cartilages, ligaments),
   - **Registered/adapted upper-body systems** (upper-limb/thorax/head-neck muscles, peripheral nerves, vessels, brain, macro lymphatics) warped/scaled from Z-Anatomy onto the female skeletal frame in Blender — **honestly tagged `provenance_type = 'adapted_registered'` in both database and UI** so students are never misled into believing male-derived upper-body meshes are cadaveric female segmentations!
2. **Ligaments, Tendons, Fascia, and Micro-Structures:** Z-Anatomy includes major named ligaments and tendons, though smaller fascial planes, joint capsules, **capillaries**, micro-lymphatics, and histological skin strata are simplified or absent (Section 3.4).
3. **Registration Mismatch When Mixing Sources:** Combining Z-Anatomy meshes with HuBMAP GLBs or BoneHub STLs causes **spatial misalignment** (different donor heights, postures, coordinate systems, and units — meters vs millimeters, Z-up vs Y-up). Do **not** blindly merge meshes from different subjects without manual registration in Blender and anatomical review.

### 3.3 Deep Dive: Licensing & Legal Provenance Analysis

> **Disclaimer:** This section summarizes verified license texts and open-source engineering norms, **not** formal legal advice. Obtain counsel sign-off before commercial launch or fundraising.

#### A. Z-Anatomy License Discrepancy (`CC BY 4.0` on Zenodo vs `CC BY-SA 4.0` on GitHub) **[VERIFIED]**
- Zenodo v1.0 (`10.5281/zenodo.4953712`, June 15, 2021, ~130 MB) displays **`CC BY 4.0`** in its record metadata.
- However, Z-Anatomy's GitHub ecosystem (`Z-Anatomy/Models-of-human-anatomy`, `LluisV/Z-Anatomy`), derivative web atlases, and project credits distribute assets under **`CC BY-SA 4.0`**, in part because:
  1. It builds historically on **BodyParts3D** (originally `CC BY-SA 2.1 JP`, though DBCLS later updated archive terms to `CC BY 4.0`).
  2. It bundles textual definitions adapted from **Wikipedia** (`CC BY-SA 4.0`).
- **Binding Engineering Policy:** **Treat ALL Z-Anatomy assets and bundled text as `CC BY-SA 4.0`.** Do not rely on the Zenodo v1.0 metadata tag to strip ShareAlike obligations.

#### B. Does `CC BY-SA 4.0` Force Our Web App Code to Be Open Source?
- Under **Creative Commons guidance**, `CC BY-SA 4.0` is **not designed for software** and distinguishes **Adapted Material** from **Separate Works (Collections / Aggregates)**.
- **If** the web app source code (React/TypeScript/Django) is architected cleanly **separate** from the 3D assets — fetching standard `.glb` files at runtime over HTTP rather than compiling/embedding them into proprietary binaries — **the application code itself is generally treated as a separate work**, *not* an adaptation of the 3D model.
- **What IS bound by ShareAlike (`CC BY-SA 4.0`):** Any **modified GLB/mesh** (decimated, re-textured, merged, renamed, sculpted derivatives of Z-Anatomy) and any **adapted Wikipedia text** must themselves remain downloadable/reusable under `CC BY-SA 4.0`, with visible attribution to Z-Anatomy (Gauthier Kervyn, Lluís Vinent) and BodyParts3D (DBCLS), license links, and change notes.
- **CRITICAL Anti-DRM Clause:** `CC BY-SA 4.0` strictly **forbids Effective Technological Measures (DRM)** or legal terms that stop users from downloading, extracting, or reusing the licensed 3D assets. **Do NOT encrypt `.glb` files, obfuscate them with custom binary DRM, or add Terms of Service clauses prohibiting asset extraction of CC BY-SA models.** Note: You *may* charge for the software platform, quizzes, progress tracking, accounts, and **original authored** clinical explanations/UX around those open models!
- **Locked Project License Decision (100% Free App):**
  - **Codebase:** **MIT License** (clean separation — runtime HTTP GLB loading keeps code legally distinct from `CC BY-SA 4.0` 3D assets).
  - **Modified 3D Assets (GLBs):** **`CC BY-SA 4.0`** (with exact source-per-bundle attribution: Z-Anatomy, BodyParts3D, HuBMAP HRA, BoneHub, DU/SimTK).
  - **Original Authored Educational Copy & Quizzes:** **`CC BY 4.0`** (maximum educational reuse); any Wikipedia-seeded drafts remain explicitly tagged `CC BY-SA 4.0` and visually marked as seed/draft until replaced or reviewed.
- **Best-Practice Transparency Page:** Publish a public `/licenses` and `/assets/manifest` page providing attribution, change logs, and direct download links for the modified `CC BY-SA 4.0` GLB derivatives (this simultaneously fulfills ShareAlike honorably and earns trust from medical educators).

#### C. Terminology & Educational Text Licensing Matrix

| Source | License | Commercial Use? | Derivatives / Editing? | Platform Policy |
| :--- | :--- | :--- | :--- | :--- |
| **FMA (Foundational Model of Anatomy)** | `CC BY 4.0` (modern repo distributions) **[VERIFIED]** | Yes | Yes | **Approved** primary ontology ID anchor (`fma_id`); verify exact snapshot license on download. |
| **UBERON** | `CC BY 3.0` (or newer compatible) **[VERIFIED]** | Yes | Yes | **Approved** cross-species/crosswalk ontology anchor (`uberon_id`). |
| **TA2 (Terminologia Anatomica 2, FIPAT/IFAA)** | **`CC BY-ND 4.0`** (individual terms = public domain; PDF = no derivatives) **[VERIFIED]** | Unaltered PDF only | **No** without written FIPAT consent | **Caution!** Individual anatomical names may be used, **do NOT bundle, alter, or redistribute `TA2.csv` / modified TA2 database files** without FIPAT written permission. Track internal audit defects independently. |
| **SNOMED CT** | Free in **50+ member nations** (US, UK, CA, AU, etc.); annual fees in non-member nations (Band A ~\$1,954, B ~\$1,303, C ~\$652) **[VERIFIED]** | Conditional on geography | Via Affiliate License | **Defer to P2/P3**; unnecessary for MVP student anatomy learning; avoid non-member licensing overhead early. |
| **Wikipedia (Anatomy)** | `CC BY-SA 4.0` **[VERIFIED]** | Yes | Yes (must stay `CC BY-SA 4.0`) | **Permitted as draft seed only** if tagged `license = 'CC-BY-SA-4.0'`, attributed, and kept separate from `CC BY 4.0` original prose — **prefer originally authored/SME-reviewed `CC BY 4.0` text** for cleanest reuse. |
| **OpenStax *A&P 2e*** | **`CC BY-NC-SA 4.0`** **[VERIFIED]** | **NO** *(Non-Commercial only)* | Yes (NC+SA only) | **Avoid by default** — legally allowed in a strictly 100% free app, **but** `-NC` blocks future non-profit sponsorships, ad-free sustainability mirrors, or paid companion services. Prefer **`CC BY 4.0`** sources (e.g., 2013 1st ed. verified `CC BY 4.0` on openstax.org) or original prose. |
| **StatPearls** | **`CC BY-NC-ND 4.0`** **[VERIFIED]** | **NO** | **NO** *(No Derivatives!)* | **BLOCKED** even for free apps — `-ND` prohibits rewriting, shortening, or converting into flashcards/quizzes. Link out only if desired. |
| **Original SME-Authored Content** | **`CC BY 4.0`** (locked free-edu decision) | Yes | Yes | **Recommended** for clinical correlations, descriptions, quiz items, and explanations. |

### 3.4 Z-Anatomy Completeness Audit by Requested System **[VERIFIED / ASSUMPTION]**

| Requested System | Z-Anatomy Gross Coverage | Known Limitation | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| Skeletal (bones & joints) | Strong (named bones, major cartilages/ligaments) **[VERIFIED]** | Fine osteological landmarks may be textures/labels rather than separate meshes | Keep bones selectable; add surface landmark pin overlays in P1 |
| Muscular (muscles, tendons, ligaments) | Strong (major superficial & deep muscles, named tendons/ligaments) **[VERIFIED]** | Male reference only; fine aponeuroses/bursae simplified | Document reference sex; note functional groups in metadata |
| Circulatory (arteries, veins, **capillaries**) | Strong for heart, major arteries/veins & named branches **[VERIFIED]**; **Capillaries: Minimal/Absent** **[VERIFIED]** | **Capillaries are microscopic (5–10 µm)**; curves/bevels in Blender fail raw glTF export | Convert Blender curves→meshes carefully; add P2 micro-vascular capillary bed inset |
| Nervous (brain, spinal cord, nerves) | Strong macro CNS + major peripheral nerves **[VERIFIED]** | Deep brain nuclei/sub-cortical pathways less detailed than SPL Brain Atlas | Phase 2 supplement with Open Anatomy SPL/NAC Brain (`3D Slicer License`) |
| Respiratory | Good (trachea, bronchi, lungs, larynx) **[ASSUMPTION — verify in Phase 0]** | Alveoli/terminal bronchioles absent | P2 micro-anatomy alveolus inset |
| Digestive | Good (GI tract, liver, gallbladder, pancreas, accessory organs) **[ASSUMPTION — verify in Phase 0]** | Villi/hepatic lobules absent | P2 micro-anatomy inset |
| Urinary | Good (kidneys, ureters, bladder, urethra) **[ASSUMPTION — verify in Phase 0]** | Nephrons/glomeruli absent | P2 micro-anatomy nephron inset |
| Reproductive | **Male complete; Female partial subset** (~260–300 trunk/pelvic structures total across female subset) **[VERIFIED]** | Full parity female body missing | P1/P2 supplement from HuBMAP HRA (`CC BY 4.0`) + transparent badge |
| Endocrine | **Good macro glands** (thyroid, parathyroids, adrenals, pituitary, pineal, pancreas) **[VERIFIED]** | Diffuse endocrine cells & histology absent | P2 histology diagrams |
| Lymphatic | **Moderate** (major trunks, ducts, major regional node chains) **[VERIFIED]** | Micro-lymphatic plexuses absent | Note regional drainage visually + educational text diagrams |
| Integumentary (skin & layers) | **Low–Moderate (macro envelope only)** **[VERIFIED]** | **No epidermal strata, dermis, hair follicles, or sweat glands** in 3D | Macro envelope controls layer reveal; P1/P2 interactive SVG/3D skin cross-section |

### 3.5 Recommended Asset Strategy (100% Free, Male + Female Required in MVP)

1. **MVP (Phase 0–2) — Dual Male & Female Open-Source Bodies:**
   - **Male Whole-Body Atlas:** **Z-Anatomy (male)** (`CC BY-SA 4.0`), covering all 11 gross systems via automated Blender → `gltf-transform` pipeline. Verify exact per-system mesh counts and defects in Phase 0.
   - **Female Whole-Body Hybrid Assembly (MVP P0!):** Built in Blender by registering verified open datasets into one shared anatomical coordinate frame (meters, `+Y` up):
     - **Skeleton (143 bones):** **BoneHub VHF (`CC BY 4.0`)** — explicitly tagging the VHF donor's **6th lumbar vertebra (L6)** anatomical variant in the Inspector Panel!
     - **Pelvic/Reproductive/Visceral Organs:** **HuBMAP HRA v2.2 Female (`CC BY 4.0`)** + **Z-Anatomy Female subset (`CC BY-SA 4.0`)**.
     - **Lower-Extremity Muscles/Ligaments (Pelvis→Ankle, 76 muscles):** **University of Denver / SimTK VHF (`CC BY 4.0`)**.
     - **Upper-Body Shared Systems (Upper-Limb/Thorax/Head-Neck Muscles, Peripheral Nerves, Vessels, Brain, Macro Lymphatics):** Adapted/registered from **Z-Anatomy** (`CC BY-SA 4.0`) onto the female skeleton — explicitly labeled **`Adapted from reference model`** in the Inspector Panel (zero misrepresentation!).
     - **Female Integumentary Envelope:** Aligned VHF/HuBMAP outer skin shell (or sculpted `CC BY-SA 4.0` envelope covering registered body dimensions).
2. **Post-MVP Enhancements (Phase 3–4):**
   - Replace adapted upper-body female meshes incrementally as community/open-source cadaveric segmentations improve (contributions welcome via open-source pipeline!).
   - Add **SPL/NAC Brain Atlas** deep-dive module (`3D Slicer License`) + interactive **Micro-Anatomy Companion Insets** (capillary beds, skin strata, nephron, alveolus, lymph node).
3. **Paid Commercial Assets (Zygote Media Group):** **Out of scope** for a 100% free application unless independently grant-funded.

---

## 4. Technology Stack Evaluation & Recommendations

Every technology listed in the project brief is evaluated critically below. Alternatives are recommended **only** where there is a measurable technical or maintenance advantage.

### 4.1 Evaluation Summary Table

| Layer | Brief Candidate | Verdict | Recommended Choice | Key Technical Justification |
| :--- | :--- | :--- | :--- | :--- |
| **UI Framework** | React + TypeScript | **ADOPT** | **React 19 + TypeScript (strict mode) + Vite** | Huge ecosystem, strong static typing for ontology/API contracts, clean synergy with R3F v9, fast HMR/bundling via Vite (SPA — SSR/Next.js unnecessary for an authenticated/WebGL app workbench; add lightweight static marketing/SEO pages separately if needed). |
| **3D Engine** | Three.js + React Three Fiber | **ADOPT (with version strategy)** | **Three.js (`r171+`) + R3F v9 (WebGL 2 default) + `@react-three/drei` + `three-mesh-bvh`** | R3F v9 is **production-stable** on React 19 **[VERIFIED]**. Do **not** blindly adopt R3F v10 beta as MVP base — keep custom shaders/materials cleanly abstracted (or author new ones in TSL later) so migrating to `WebGPURenderer` (which auto-falls back to WebGL 2) is low-risk in V2+. **Avoid** running thousands of anatomy meshes as individual React JSX components; use an imperative Three.js scene controller mounted inside R3F `<primitive>` / hooks for zero-reconciliation overhead! |
| **3D State Management** | *(unspecified)* | **ADD** | **Zustand** (with transient subscriptions) + **TanStack Query** (server cache) | Decouples 60 FPS pointer/camera/hover events from React re-renders. TanStack Query handles API caching, search debouncing, and quiz state cleanly. |
| **Styling** | Tailwind CSS | **ADOPT (v4)** | **Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first `@theme`)** | Rust-based Oxide engine, zero JS config bloat, native CSS custom properties ideal for clinical light/dark themes and accessible focus rings **[VERIFIED]**. Pair with **Radix UI / React Aria** headless primitives for accessible dialogs, drawers, trees, sliders, and comboboxes (never hand-roll WCAG keyboard widgets). |
| **Backend Framework** | Django + DRF | **REFINE → Django Ninja** | **Django 5.x + Django Ninja** *(DRF viable fallback if team already knows DRF well)* | Django's ORM, migrations, built-in **Admin** (huge win for medical reviewers editing structures/clinical notes/quizzes!), auth/RBAC, and **native `django.contrib.postgres` `pg_trgm` support** are ideal **[VERIFIED]**. **Django Ninja** replaces DRF's verbose serializers with FastAPI-style Pydantic schemas, strict type hints, OpenAPI auto-gen (feeds TypeScript client generation via `openapi-typescript`), and faster JSON throughput — while keeping 100% of Django's battle-tested core. **Why NOT FastAPI?** No built-in ORM, migrations, auth, or Admin; extra wiring adds effort without real benefit because this API is CRUD/search/grading (not long-lived LLM streaming microservices). *(If AI tutor streaming is added in V3, attach a small async ASGI/FastAPI microservice or Django async SSE endpoint then.)* |
| **Database** | PostgreSQL | **ADOPT** | **PostgreSQL 16/17** with `pg_trgm` + `tsvector` FTS (+ `ltree` optional for hierarchy) | Relational integrity across structures, ontology crosswalks, partonomy graphs, quiz items, and FSRS logs. **`pg_trgm` GIN indexes** solve anatomical typo tolerance (`sternocladomastoid` → *Sternocleidomastoid*) without deploying Elasticsearch/Meilisearch in MVP **[VERIFIED]**. |
| **Search** | *(unspecified)* | **SIMPLIFY** | **PostgreSQL FTS + `pg_trgm`** (API) + optional **MiniSearch** offline cache | Zero extra infrastructure for ~4,000–10,000 structures + synonyms. Sub-15 ms indexed queries at this scale. Revisit Meilisearch/Typesense only if corpus expands past >100k multi-lingual articles. |
| **3D Asset Format** | GLB / glTF | **ADOPT (with codecs)** | **GLB (glTF 2.0) + Meshopt (`EXT_meshopt_compression`) + KTX2/BasisU (when textured) + `gltf-transform`** | Open web standard. **Meshopt** beats Draco for mobile anatomy apps: tiny ~20–30 KB WASM decoder vs ~150–250+ KB for Draco, **3–6× faster decode on mobile**, and compresses morphs/animations if added later **[VERIFIED]**. Serve with HTTP **Brotli/Gzip** to match Draco's transfer size. |
| **Binary Asset Hosting / CDN** | *(unspecified)* | **ADD** | **Cloudflare R2 + Cloudflare CDN** (immutable content-hashed GLBs) | **\$0.00/GB egress** vs AWS CloudFront ~\$0.085/GB+ (28–41% higher in India/APAC/SA) **[VERIFIED]**. Storage ~\$0.015/GB-mo (shifting to \$0.0185/GB-mo in Jan/Mar 2027) **[VERIFIED]**. Critical for global students downloading 15–60 MB of GLB assets! |
| **Spaced Repetition** | *(unspecified)* | **ADD (P1)** | **`ts-fsrs`** (or Python `fsrs` on backend for authoritative grading) | FSRS (Difficulty, Stability, Retrievability) avoids SM-2 "Ease Hell" and cuts long-term review load by ~20–30% on large anatomy decks **[VERIFIED]**. |
| **3D Asset Pipeline** | *(unspecified)* | **ADD (Offline CI)** | **Blender 4.x (headless Python) + `@gltf-transform/cli`** | Reproducible, scripted builds from pinned source `.blend` versions to web-optimized per-system GLBs + `asset-manifest.json` + automated QA metrics. |
| **Caching / Async Jobs** | *(unspecified)* | **DEFER (P2)** | No Redis/Celery in MVP; add **Redis** in P2 for rate-limiting/caching/analytics rollups | Keep MVP ops minimal (1 web app container + 1 Postgres + R2 CDN). |
| **Auth** | *(unspecified)* | **ADD (P1)** | **Django session auth (HTTP-only SameSite cookies) or JWT/OAuth2** (e.g., `django-allauth` headless) | **Zero login required** to explore 3D atlas, search, and take guest quizzes! Accounts are strictly for cloud progress, FSRS decks, and bookmarks. |

### 4.2 Deep Trade-off: Should MVP Even Have a Backend?

Consider two real deployment approaches for Phase 1 vs Phase 2:

| Approach | Description | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **A. Static-First (Phase 1 only)** | React/R3F SPA + R2-hosted GLBs + static JSON catalog + MiniSearch client index. | Fastest possible proof-of-life; zero server cost; validates 3D rendering, mobile Safari memory, and layer UX immediately. | No CMS/Admin for medical reviewers, no user progress sync, no server-validated quizzes, harder content editing at 4,000+ entries. | **Use for Phase 1 (Core Viewer Milestone)** |
| **B. Full Stack (Phase 2+)** | Same SPA + R2 GLBs + **Django Ninja + PostgreSQL** API & Admin. | Structured relational ontology, editorial workflow with draft/reviewed states, `pg_trgm` fuzzy search, persistent quiz/FSRS history, clean future LMS path. | Hosting cost + backend engineering scope (manageable on a single container + managed Postgres). | **Use for MVP Launch (Phase 2)** |
| **C. Headless BaaS (Supabase)** | Replace Django + Postgres with Supabase Edge Functions + Auto-REST + Studio. | Faster initial CRUD setup, built-in Auth/Storage. | Worse fit for complex ontology validation, custom medical reviewer Admin workflows, Python 3D/data-ingestion scripts (Blender/ontology crosswalks share Python!), and vendor lock-in; note Storage egress still needs R2 anyway. | **Rejected** — Django + Postgres keeps entire data/ontology/API pipeline in Python with superior Admin tooling. |

---

## 5. Proposed Application Architecture

### 5.1 System Architecture Diagram

```mermaid
flowchart LR
    subgraph Pipeline["Offline Asset & Data Pipeline (CI / Build Machine)"]
        SRC["Z-Anatomy .blend + HuBMAP GLBs + FMA/UBERON"]
        BL["Blender 4.x Headless Python (Normalize, Flatten, Curve->Mesh, Decimate)"]
        GT["gltf-transform (Weld, Quantize, Meshopt, KTX2)"]
        MAN["manifest.json + geometry_audit.json + attribution.json"]
        SRC --> BL --> GT --> MAN
    end

    subgraph Storage["Edge & Object Storage"]
        R2["Cloudflare R2 + Edge CDN (Versioned GLBs, Brotli, Immutable Cache, No DRM)"]
    end

    subgraph Backend["Application Backend (Python)"]
        DJ["Django 5 + Django Ninja REST API (OpenAPI 3.1)"]
        ADM["Django Admin (Medical Content Review & Quiz Authoring)"]
        PG[("PostgreSQL 16/17 (Structures, Ontologies, Content, Quizzes, FSRS, pg_trgm)")]
        DJ --> PG
        ADM --> PG
    end

    subgraph Client["Web Client (Browser / PWA)"]
        UI["React 19 + TypeScript + Tailwind v4 + Radix UI"]
        TQ["TanStack Query (API Cache)"]
        ZS["Zustand Store (Selection, Visibility, Layers, History)"]
        R3F["R3F v9 Canvas + Imperative Three.js Scene Engine + three-mesh-bvh"]
        SW["Browser Cache / Service Worker (Optional P2 Offline)"]
        UI <--> TQ
        UI <--> ZS
        ZS <--> R3F
        R3F --> SW
    end

    GT -->|"Upload hashed GLBs"| R2
    MAN -->|"Ingest metadata seed"| DJ
    R2 -->|"HTTP GET GLBs (zero egress)"| R3F
    TQ -->|"JSON REST /api/v1/*"| DJ
```

### 5.2 Core Architectural Principles

1. **Strict Separation of 3D Scene Graph from React Reconciliation**
   - Rendering 3,500+ anatomical meshes as declarative `<mesh>` JSX nodes causes massive React reconciler overhead on every selection/visibility update.
   - Instead, a dedicated **imperative `AnatomySceneController` class** owns Three.js `Group`s, `BatchedMesh`/mesh lookup dictionaries (`Map<structureId, MeshRef[]>`), BVH trees, material clones/overrides, clipping planes, and `requestAnimationFrame` camera tweens. React components communicate via Zustand store actions (`select(id)`, `setSystemOpacity(sys, val)`, `isolate([ids])`, `flyTo(id)`).
2. **Metadata-Driven Asset Contract (No Hardcoded Names in Frontend)**
   - The frontend **never** hardcodes strings like `"Femur.l"` or Blender collection assumptions.
   - Every GLB node stores an immutable canonical ID (`extras.structure_key`, e.g., `za_femur_l` mapped to `structures.slug` / `fma_id` in `manifest.json` and PostgreSQL).
3. **Immutable Content-Hashed Assets & Open Derivative Endpoint**
   - GLB URLs use SHA-256 content hashes (e.g., `/assets/v1.2/male/skeletal.<hash>.glb`) with `Cache-Control: public, max-age=31536000, immutable`. Updating a single bone only busts that system chunk, never the whole atlas.
   - A public `/licenses` route lists every asset bundle's license, upstream credit, modifications made, and direct download link — satisfying `CC BY-SA 4.0` cleanly.
4. **Decoupled Content Lifecycle & Editorial Safety**
   - Every structure's educational text carries `review_status` (`unreviewed_seed`, `draft`, `clinically_reviewed`, `needs_revision`), `source_license`, and `reviewer_id`. The UI displays a subtle provenance badge so students know whether text is seed reference or physician/anatomist-reviewed.
5. **Graceful Degradation**
   - If WebGL fails, context is lost (`webglcontextlost`), or a user navigates solely by screen reader, the **accessible Structure Tree, Search, Info Panel, and non-spatial MCQ Quizzes remain 100% functional** without crashing the app.

### 5.3 Runtime Interaction Sequence (Search → Load → Focus → Inspect)

```mermaid
sequenceDiagram
    participant U as Student
    participant UI as React Search (Combobox)
    participant API as Django Ninja + Postgres
    participant ST as Zustand Scene Store
    participant ENG as Three.js Scene Engine
    participant CDN as Cloudflare R2 CDN

    U->>UI: Types "sternocladomastoid" (typo)
    UI->>API: GET /api/v1/search?q=sternocladomastoid
    API-->>UI: Ranked pg_trgm hits (Sternocleidomastoid L/R, system=muscular)
    U->>UI: Selects "Sternocleidomastoid muscle (Left)"
    UI->>ST: dispatch(focusStructure("mus_sternocleidomastoid_l"))
    ST->>ENG: ensureSystemLoaded("muscular")
    alt Muscular GLB not yet loaded
        ENG->>CDN: GET muscular.<hash>.glb (Meshopt)
        CDN-->>ENG: Stream + WASM decode in worker
        ENG->>ENG: Flatten nodes, bind extras.structure_key, build BVH
    end
    ENG->>ENG: Reveal if hidden, dim context layers (optional)
    ENG->>ENG: Ease camera to structure AABB bounding sphere
    ENG->>ENG: Apply selection highlight material override
    UI->>API: GET /api/v1/structures/mus_sternocleidomastoid_l
    API-->>UI: Full card (name, Latin, description, function, relations, clinical, license)
    UI-->>U: Info Panel opens + aria-live announces selection
```

---

## 6. Database Schema & Anatomical Data Organization

### 6.1 Domain Modeling Decisions

1. **Ontology-Anchored Identity:** Every anatomical structure receives an internal UUID primary key (`id`), a stable human-readable `slug` (used in URLs and GLB `extras`), and nullable crosswalk IDs (`fma_id`, `uberon_id`, `ta_code_ref` — note: **term reference only**, never redistributing modified TA2 database dumps!).
2. **Dual Hierarchy: Strict System Membership vs. DAG Partonomy & Relations**
   - A structure belongs to one **primary** anatomical system (for layer defaults) and optionally **secondary** systems (e.g., *Pancreas* is both **Digestive** and **Endocrine**; *Ovaries/Testes* are **Reproductive** and **Endocrine**!).
   - Anatomical containment (*part-of*) and regional membership (*Thorax*, *Upper Limb*, *Head & Neck*) are modeled via join tables / adjacency graphs, **not** forced into a rigid single-parent tree.
3. **Paired Laterality Handling:** Store left, right, and bilateral concepts explicitly (`laterality ENUM('left','right','midline','bilateral')`, plus `paired_group_id` linking `Femur (Left)` ↔ `Femur (Right)` ↔ conceptual `Femur`). This allows **one shared educational record** (`structure_concepts`) to power both Left and Right selectable meshes without duplicating descriptions!
4. **Asset Version Decoupling:** Mesh bindings live in `asset_bindings` referencing `asset_bundles` (e.g., `male-z-anatomy-v1.0`, `female-hubmap-v2.2`), so upgrading from Z-Anatomy v1 to v1.1 or future community female upgrades never destroys quiz histories, user bookmarks, or educational text.
5. **Multilingual & Synonym-Ready:** Synonyms (Latin, English, eponym, clinical abbreviation like `SCM`, `IVC`, `ACL`) live in a dedicated `structure_synonyms` table indexed via `pg_trgm`.

### 6.2 Entity-Relationship Diagram

```mermaid
erDiagram
    ANATOMY_SYSTEM ||--o{ STRUCTURE_CONCEPT : "primary_system"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_SYSTEM_MAP : "secondary_systems"
    ANATOMY_SYSTEM ||--o{ STRUCTURE_SYSTEM_MAP : "maps"
    BODY_REGION ||--o{ STRUCTURE_REGION_MAP : "contains"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_REGION_MAP : "located_in"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_INSTANCE : "has_L_R_midline"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_SYNONYM : "aka"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_RELATION : "source"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_RELATION : "target"
    STRUCTURE_CONCEPT ||--o{ STRUCTURE_CONTENT : "has_educational_copy"
    ASSET_RELEASE ||--o{ ASSET_BUNDLE : "contains_system_GLBs"
    ASSET_BUNDLE ||--o{ ASSET_BINDING : "maps_node_keys"
    STRUCTURE_INSTANCE ||--o{ ASSET_BINDING : "bound_to_mesh"
    QUIZ ||--o{ QUIZ_QUESTION : "includes"
    QUIZ_QUESTION }o--o| STRUCTURE_INSTANCE : "targets_pin"
    QUIZ_QUESTION }o--o| STRUCTURE_CONCEPT : "tests_concept"
    USER ||--o{ QUIZ_ATTEMPT : "submits"
    QUIZ ||--o{ QUIZ_ATTEMPT : "graded_for"
    USER ||--o{ FSRS_CARD_STATE : "reviews"
    STRUCTURE_CONCEPT ||--o{ FSRS_CARD_STATE : "schedules"
    USER ||--o{ USER_BOOKMARK : "saves"
    USER ||--o{ SAVED_VIEW : "shares"
```

### 6.3 Core PostgreSQL DDL Specification

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- 1. Core Taxonomy & Reference Tables
CREATE TABLE anatomy_systems (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            TEXT UNIQUE NOT NULL,          -- 'skeletal', 'muscular', 'circulatory', ...
    name            TEXT NOT NULL,
    default_layer_order SMALLINT NOT NULL,         -- 1=deepest (skeletal), 100=outermost (integumentary)
    accent_hex      CHAR(7) NOT NULL,              -- muted clinical color token for UI dots/legend
    description     TEXT NOT NULL DEFAULT ''
);

CREATE TABLE body_regions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            TEXT UNIQUE NOT NULL,          -- 'head-neck', 'thorax', 'abdomen', 'pelvis', 'upper-limb', 'lower-limb', 'back'
    name            TEXT NOT NULL,
    parent_id       UUID REFERENCES body_regions(id) ON DELETE SET NULL,
    camera_preset   JSONB                          -- {pos:[x,y,z], target:[x,y,z], fov:35}
);

-- 2. Conceptual Structure (shared educational identity for Left/Right pairs)
CREATE TABLE structure_concepts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                TEXT UNIQUE NOT NULL,      -- 'femur', 'sternocleidomastoid', 'heart'
    canonical_name      TEXT NOT NULL,             -- English TA-aligned preferred name
    latin_name          TEXT,                      -- e.g., 'Musculus sternocleidomastoideus'
    primary_system_id   UUID NOT NULL REFERENCES anatomy_systems(id),
    classification      TEXT NOT NULL,             -- 'long bone', 'skeletal muscle', 'artery', 'nerve', 'organ', ...
    difficulty_tier     SMALLINT NOT NULL DEFAULT 2 CHECK (difficulty_tier BETWEEN 1 AND 3), -- 1=Foundational, 2=Interm, 3=Advanced
    is_microscopic_ref  BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE for capillary/histology concepts without 3D macro mesh
    fma_id              TEXT,                      -- e.g., 'FMA:9611' (CC BY 4.0)
    uberon_id           TEXT,                      -- e.g., 'UBERON:0000981' (CC BY 3.0)
    ta_term_code        TEXT,                      -- Identifier reference ONLY; do NOT import/redistribute TA2 file
    snomed_id           TEXT,                      -- Optional future P2/P3 (member-territory licensing check required)
    layer_depth_rank    SMALLINT NOT NULL DEFAULT 50, -- 0 (deepest marrow/core) -> 100 (epidermis)
    search_vector       TSVECTOR,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_concepts_system ON structure_concepts(primary_system_id);
CREATE INDEX idx_concepts_fma ON structure_concepts(fma_id) WHERE fma_id IS NOT NULL;
CREATE INDEX idx_concepts_uberon ON structure_concepts(uberon_id) WHERE uberon_id IS NOT NULL;
CREATE INDEX idx_concepts_fts ON structure_concepts USING GIN(search_vector);
CREATE INDEX idx_concepts_name_trgm ON structure_concepts USING GIN(canonical_name gin_trgm_ops);
CREATE INDEX idx_concepts_latin_trgm ON structure_concepts USING GIN(latin_name gin_trgm_ops);

-- Multi-system membership (e.g., Pancreas = Digestive + Endocrine)
CREATE TABLE structure_system_map (
    concept_id      UUID REFERENCES structure_concepts(id) ON DELETE CASCADE,
    system_id       UUID REFERENCES anatomy_systems(id) ON DELETE CASCADE,
    PRIMARY KEY (concept_id, system_id)
);

CREATE TABLE structure_region_map (
    concept_id      UUID REFERENCES structure_concepts(id) ON DELETE CASCADE,
    region_id       UUID REFERENCES body_regions(id) ON DELETE CASCADE,
    PRIMARY KEY (concept_id, region_id)
);

-- 3. Selectable Physical Instance (separates Left vs Right vs Midline in 3D)
CREATE TABLE structure_instances (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concept_id      UUID NOT NULL REFERENCES structure_concepts(id) ON DELETE CASCADE,
    instance_key    TEXT UNIQUE NOT NULL,          -- 'mus_sternocleidomastoid_l', 'bone_femur_r'
    display_name    TEXT NOT NULL,                 -- 'Sternocleidomastoid muscle (Left)'
    laterality      TEXT NOT NULL CHECK (laterality IN ('left','right','midline','bilateral')),
    sex_specificity TEXT NOT NULL DEFAULT 'shared' CHECK (sex_specificity IN ('shared','male','female')),
    provenance_type TEXT NOT NULL DEFAULT 'cadaveric_reference'
                    CHECK (provenance_type IN ('cadaveric_male','cadaveric_female','cadaveric_reference','adapted_registered','macro_envelope')),
    source_dataset  TEXT NOT NULL,                 -- 'Z-Anatomy' | 'HuBMAP HRA v2.2' | 'BoneHub VHF' | 'DU SimTK VHF'
    anatomical_variant_note TEXT,                  -- e.g., 'Donor variant: 6th lumbar vertebra (L6) present in Visible Human Female'
    bounding_box    JSONB,                         -- {min:[x,y,z], max:[x,y,z]} in canonical viewer space (meters, Y-up)
    centroid        JSONB,                         -- [x,y,z] for label anchors & camera target
    preferred_camera JSONB                         -- Optional hand-tuned orbit direction & distance
);

CREATE INDEX idx_instances_concept ON structure_instances(concept_id);

-- 4. Synonyms & Fuzzy Search Index
CREATE TABLE structure_synonyms (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concept_id      UUID NOT NULL REFERENCES structure_concepts(id) ON DELETE CASCADE,
    term            TEXT NOT NULL,
    term_type       TEXT NOT NULL CHECK (term_type IN ('english','latin','abbreviation','eponym','legacy','spelling_variant')),
    locale          TEXT NOT NULL DEFAULT 'en'
);
CREATE INDEX idx_synonyms_trgm ON structure_synonyms USING GIN(term gin_trgm_ops);
CREATE INDEX idx_synonyms_concept ON structure_synonyms(concept_id);

-- 5. Directed Anatomical Relationships (Graph Queries!)
CREATE TABLE structure_relations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id       UUID NOT NULL REFERENCES structure_concepts(id) ON DELETE CASCADE,
    target_id       UUID NOT NULL REFERENCES structure_concepts(id) ON DELETE CASCADE,
    relation_type   TEXT NOT NULL CHECK (relation_type IN (
        'part_of','articulation','origin_at','insertion_at',
        'arterial_supply','venous_drainage','innervated_by',
        'lymphatic_drainage','adjacent_to','branches_from','tributary_of'
    )),
    notes           TEXT,
    UNIQUE (source_id, target_id, relation_type)
);
CREATE INDEX idx_rel_source ON structure_relations(source_id, relation_type);
CREATE INDEX idx_rel_target ON structure_relations(target_id, relation_type);

-- 6. Educational Content (Strict Provenance & License Tracking)
CREATE TABLE structure_contents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concept_id          UUID NOT NULL REFERENCES structure_concepts(id) ON DELETE CASCADE,
    locale              TEXT NOT NULL DEFAULT 'en',
    location_summary    TEXT NOT NULL DEFAULT '',
    description_md      TEXT NOT NULL DEFAULT '',
    function_md         TEXT NOT NULL DEFAULT '',
    clinical_notes_md   TEXT NOT NULL DEFAULT '',
    micro_inset_url     TEXT,                      -- Optional SVG/GLB inset for skin layers, capillaries, etc.
    source_attribution  TEXT NOT NULL,             -- e.g., 'Original SME-authored' or 'Wikipedia (CC BY-SA 4.0)'
    content_license     TEXT NOT NULL,             -- 'CC-BY-4.0' (default original) | 'CC-BY-SA-4.0' (Wikipedia-derived)
    review_status       TEXT NOT NULL DEFAULT 'unreviewed_seed'
                        CHECK (review_status IN ('unreviewed_seed','draft','clinically_reviewed','needs_revision')),
    reviewed_by         TEXT,
    reviewed_at         TIMESTAMPTZ,
    UNIQUE (concept_id, locale)
);

-- 7. Versioned 3D Asset Releases & Mesh Bindings
CREATE TABLE asset_releases (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version_tag     TEXT UNIQUE NOT NULL,          -- 'male-za-1.0.0'
    sex_model       TEXT NOT NULL CHECK (sex_model IN ('male','female','regional')),
    source_dataset  TEXT NOT NULL,                 -- 'Z-Anatomy' | 'HuBMAP HRA v2.2' | 'SPL Brain'
    license_id      TEXT NOT NULL,                 -- 'CC-BY-SA-4.0' | 'CC-BY-4.0'
    attribution_txt TEXT NOT NULL,
    derivative_archive_url TEXT,                   -- Public download link to modified GLBs for CC BY-SA compliance
    is_active       BOOLEAN NOT NULL DEFAULT FALSE,
    published_at    TIMESTAMPTZ
);

CREATE TABLE asset_bundles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_id      UUID NOT NULL REFERENCES asset_releases(id) ON DELETE CASCADE,
    system_id       UUID REFERENCES anatomy_systems(id), -- NULL for multi-system regional bundle
    bundle_key      TEXT NOT NULL,                 -- 'skeletal_high', 'skeletal_mobile'
    tier            TEXT NOT NULL CHECK (tier IN ('desktop','mobile','proxy')),
    cdn_url         TEXT NOT NULL,                 -- Content-hashed R2 URL
    sha256          CHAR(64) NOT NULL,
    byte_size       BIGINT NOT NULL,
    triangle_count  INTEGER NOT NULL,
    mesh_count      INTEGER NOT NULL,
    UNIQUE (release_id, bundle_key, tier)
);

CREATE TABLE asset_bindings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bundle_id       UUID NOT NULL REFERENCES asset_bundles(id) ON DELETE CASCADE,
    instance_id     UUID NOT NULL REFERENCES structure_instances(id) ON DELETE CASCADE,
    gltf_node_key   TEXT NOT NULL,                 -- Matches extras.structure_key inside GLB
    submesh_count   SMALLINT NOT NULL DEFAULT 1,
    UNIQUE (bundle_id, gltf_node_key)
);

-- 8. Learning Mode, Assessments & FSRS Spaced Repetition
CREATE TABLE quizzes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            TEXT UNIQUE NOT NULL,
    title           TEXT NOT NULL,
    system_id       UUID REFERENCES anatomy_systems(id),
    region_id       UUID REFERENCES body_regions(id),
    difficulty_tier SMALLINT NOT NULL CHECK (difficulty_tier BETWEEN 1 AND 3),
    quiz_mode       TEXT NOT NULL CHECK (quiz_mode IN ('spatial_pin','identify_name','mcq','labeling','mixed')),
    is_published    BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE quiz_questions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id             UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question_type       TEXT NOT NULL CHECK (question_type IN ('spatial_pin','identify_name','mcq','label_match')),
    prompt_text         TEXT NOT NULL,
    target_instance_id  UUID REFERENCES structure_instances(id),
    target_concept_id   UUID REFERENCES structure_concepts(id),
    scene_preset        JSONB,                     -- Visible systems, hidden occluders, camera starting pose
    options_json        JSONB,                     -- For MCQ: [{id,text}] (correct answer kept server-side!)
    correct_key         TEXT NOT NULL,
    explanation_md      TEXT NOT NULL,
    order_index         SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE quiz_attempts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,                 -- FK to Django auth user table
    quiz_id         UUID NOT NULL REFERENCES quizzes(id),
    score           SMALLINT NOT NULL,
    max_score       SMALLINT NOT NULL,
    answers_json    JSONB NOT NULL,
    started_at      TIMESTAMPTZ NOT NULL,
    completed_at    TIMESTAMPTZ
);

-- FSRS card state per user & structure concept (avoids SM-2 Ease Hell)
CREATE TABLE fsrs_card_states (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,
    concept_id      UUID NOT NULL REFERENCES structure_concepts(id) ON DELETE CASCADE,
    stability       REAL NOT NULL DEFAULT 0,
    difficulty      REAL NOT NULL DEFAULT 0,
    elapsed_days    INTEGER NOT NULL DEFAULT 0,
    scheduled_days  INTEGER NOT NULL DEFAULT 0,
    reps            INTEGER NOT NULL DEFAULT 0,
    lapses          INTEGER NOT NULL DEFAULT 0,
    state           SMALLINT NOT NULL DEFAULT 0,   -- 0=New, 1=Learning, 2=Review, 3=Relearning
    due_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_review_at  TIMESTAMPTZ,
    UNIQUE (user_id, concept_id)
);
CREATE INDEX idx_fsrs_due ON fsrs_card_states(user_id, due_at);

-- 9. User Bookmarks & Shareable Views
CREATE TABLE saved_views (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    short_code      TEXT UNIQUE NOT NULL,
    user_id         UUID,                          -- Nullable for anonymous share links
    title           TEXT,
    view_state_json JSONB NOT NULL,                -- {release, camera, visibleSystems, opacities, hidden[], isolated[], selected}
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 6.4 Search Ranking Query Strategy (`pg_trgm` + FTS)

Rank search results across exact match → prefix match → acronym/synonym match → English FTS → `pg_trgm` trigram similarity (`similarity > 0.25`):
- **Weighting:** Exact canonical/synonym match (`1.0`) > Latin exact match (`0.95`) > Prefix match (`0.85`) > Abbreviation match (`0.80`) > Trigram similarity (`0.3–0.7`).
- **Paired Grouping:** Present `Sternocleidomastoid muscle` as a grouped result with compact `L` / `R` target chips so search lists aren't cluttered with duplicate bilateral entries.

---

## 7. UI/UX Architecture & User Interaction Flows

### 7.1 Visual & Aesthetic Direction: Clinical Instrumentation

The UI must feel like **precision medical reference software** (think modern radiology workstations, Swiss typographic atlases, and high-end museum plates) — *never* a startup landing page.

**Design Rules:**
- **Viewport Dominance:** On desktop, the 3D human body commands **~60–70% of horizontal width and 100% of canvas height** immediately on load — no giant hero banner pushing the body below the fold!
- **Color Palette (Neutral-First, Light & Dark Clinical Modes):**
  - **Light Atlas Mode (Default — optimal for daytime classroom/study legibility):** Subtle warm-cool alabaster radial studio backdrop (`#F4F5F7` → `#E4E7EC`) so dark vascular structures, bone ivory, and muscle crimson all separate cleanly. Panel surface `#FFFFFF` with crisp 1px `#D7DCE2` hairline borders — **zero blur/glassmorphism**, minimal soft shadow only for floating canvas controls.
  - **Dark Studio Mode (Optional — ideal for radiology/low-light study):** Deep slate-charcoal backdrop (`#11151B` → `#1B222C`) — avoids pure `#000000` halation; panels `#161B22`, borders `#2A323D`.
  - **Typography:** Clean neo-grotesque UI sans (**Inter** or **IBM Plex Sans**), tabular numerals (`font-variant-numeric: tabular-nums`) for layer percentages/quiz timers/scores, optional serif (**Newsreader** or italic sans) strictly for Latin binomial nomenclature (`*Musculus deltoideus*`). Max readable line length inside Info Panel: 55–68 characters.
  - **Anatomical Accent Colors:** Used *only* as small 8px semantic system dots and subtle active highlights — never loud button backgrounds. Selection highlight uses a crisp clinical **cyan-teal** rim/emissive (`#0E9AA7` / `#22B8CF`) distinguishable from red arteries, blue veins, yellow nerves, and cream bone (validated against deuteranopia/protanopia palettes).
- **Explicitly Avoid:** Purple/indigo gradients, glowing neon cards, repeated KPI card walls, distracting idle camera spinning, decorative micro-animations over 200 ms.

### 7.2 Desktop Workbench Layout (≥1280px)

```text
+---------------------------------------------------------------------------------+
| [Brand]  [Q Search anatomy... Ctrl+K]  [Male | Female]  [Atlas | Learn]          | 48px Top Bar
+----------------------+-------------------------------------+--------------------+
| EXPLORE  (272px)     |                                     | INSPECTOR (340px)  |
|                      |            3D VIEWPORT              |                    |
| [Systems] [Regions]  |                                     | Femur (Right)      |
|                      |                                     | Os femoris · Bone  |
| [o] Skeletal   [Eye] |            (Human Body)             | ------------------ |
| [o] Muscular   [Eye] |                                     | [Hide][Iso][Fade]  |
| [o] Circ. Art. [Eye] |                                     |                    |
| [o] Circ. Ven. [Eye] |                                     | Overview | Clinical|
| [o] Nervous    [Eye] |                                     | Relations | Links  |
| [o] Respiratory[Eye] |                                     |                    |
| [o] Digestive  [Eye] |   [A][P][L][R]   [+][-][Reset]      | Location           |
| [o] Urinary    [Eye] |                  [Clip][Labels]     | ...                |
| [o] Reprod.    [Eye] +-------------------------------------+                    |
| [o] Endocrine  [Eye] | LAYER DEPTH  [===o------] Deep->Sup | Related Structures |
| [o] Lymphatic  [Eye] | [Undo][Redo][Reset Scene][Share]    | > Hip joint        |
| [o] Integument.[Eye] +-------------------------------------+ > Tibia (Right)    |
|                      |                                     | ------------------ |
| + Hierarchy Tree     |                                     | Source: Reviewed   |
+----------------------+-------------------------------------+--------------------+
```

- **Collapsible Panels:** Both left (`272px`) and right (`340px`) drawers collapse smoothly to 0px with crisp toggle handles so students can enter full-screen **Focus / Lecture Mode** (`F`).
- **On-Canvas Floating Toolbar:** Compact single-row pill strip at bottom-center with **View Orientation (`A/P/L/R/S/I`)**, **Zoom (`+`/`-`)** *(WCAG 2.5.7 non-drag compliance)*, **Rotate Left/Right**, **Cross-Section Toggle**, **Labels Toggle**, and **Reset (`R`)**.
- **Layer Depth Control:** Always reachable at the bottom of the canvas — drag slider (or step with `[` / `]`) to smoothly peel from Integumentary (100%) → Superficial Muscle → Deep Muscle → Organs/Neurovascular → Skeleton (0%).

### 7.3 Key User Interaction Flows

#### Flow 1: First-Time Exploration (Zero-Login)
1. Land directly on `/atlas` — **immediately displays the skeletal system** (fast ~2–4 MB desktop / ~1–2 MB mobile initial GLB) in Anterior view within seconds, while user-selected or preset systems (e.g., Muscular + Major Organs) stream silently in the background with a slim non-blocking progress bar.
2. Subtle one-time inline hint (`Click any structure · Drag to orbit · Press / to search`) disappears after first interaction.
3. Hover shows lightweight pointer cursor + small name tooltip near cursor (debounced, suppressed on touch).
4. Single click selects structure, highlights it, slides open Inspector Panel with its educational card + `[Hide] [Isolate] [Fade] [X-Ray Neighbors]`.

#### Flow 2: Dissection / Peel-Back Flow
1. Student activates **Peel Mode** (`P`) or clicks `Hide` on the outermost obstructing muscle/rib/skin layer.
2. Obstructing structure fades/hides instantly; action pushes onto the **Undo Stack (`Ctrl+Z`)**.
3. Alternatively, student clicks **Isolate (`I`)** on *Biceps brachii (Left)* → hides all other structures (or **"Ghost Others"** mode: sets other visible structures to ~12% alpha so spatial context stays readable!).
4. Clicking a **Related Structure** link in the Inspector (e.g., *Musculocutaneous nerve*) smoothly reveals it, moves camera along a collision-free eased arc, and switches selection.

#### Flow 3: Learning & Quiz Mode Flow
1. Switch top mode toggle to **Learn** (or launch `Quiz this system` from the left rail).
2. Choose **Mode** (*Spatial Pin: "Click the Right Ulnar Nerve"*, *Identify: "What is highlighted?"*, *MCQ Clinical/Function*, or *Region Labeling*), **Scope** (System or Body Region), and **Difficulty** (*Foundational / Intermediate / Advanced*).
3. Quiz runner hides unrelated systems or prepares the exact camera preset from `quiz_questions.scene_preset`, disables info panel spoilers, and locks/clears structure tooltips.
4. **Spatial Pin Grading:** Student clicks a mesh in 3D → evaluates hit `instance_key` against `target_instance_id` (showing green highlight on correct, amber/red diff highlighting *both* clicked and true target on wrong + concise explanation + `Next`).
5. Results summary updates mastery breakdown by region/system and offers **"Add missed items to Review Queue (FSRS)"**.

### 7.4 Keyboard Shortcuts (Power-User & Accessibility)

| Key | Action | Key | Action |
| :--- | :--- | :--- | :--- |
| `/` or `Ctrl+K` | Open Search combobox | `1`–`6` | Anatomical view presets (Ant, Post, Lat L, Lat R, Sup, Inf) |
| `H` | Hide selected structure | `Arrow Keys` | Orbit camera step (non-drag alternative) |
| `I` | Isolate selected structure | `+` / `-` | Zoom in / out |
| `X` | Toggle Ghost/X-Ray surroundings | `[` / `]` | Step Layer Depth deeper / more superficial |
| `P` | Toggle Peel-on-Click mode | `Z` / `Ctrl+Z` | Undo visibility change |
| `R` | Reset view & visibility | `F` | Toggle fullscreen viewport (collapse sidebars) |
| `Esc` | Clear selection / close modal | `Shift+/` | Keyboard shortcuts cheat-sheet |

---

## 8. Desktop, Tablet & Mobile Experience Specification

**Rule:** Mobile is **not** a shrunk desktop layout. Breakpoints redesign panel topology, gesture grammar, and asset quality budgets.

### 8.1 Breakpoint Layout Matrix

| Breakpoint | Topology | Navigation | Structure Info | Layer & View Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Desktop (≥1280px)** | Persistent 3-zone workbench (Left Rail `272px` + Center Canvas + Right Inspector `340px`, both collapsible) | Visible system toggles, opacity sliders, hierarchy tree | Full right-side panel with tabs (`Overview`, `Clinical`, `Relations`) | Bottom dock + floating orientation/zoom bar + full keyboard support |
| **Tablet / Small Laptop (768–1279px)** | Full-bleed Canvas + collapsible **overlay drawers** (never squash 3D canvas below 50% width!) | Left drawer triggered by `Systems` button | Right slide-over drawer (`360px` max) | Compact bottom toolbar with Layer slider + Orientation menu |
| **Mobile Portrait (<768px)** | **100% Canvas-First** + Top floating search bar + **Bottom Sheet** with 3 snap detents (`Collapsed 72px` / `Peek 42%` / `Expanded 88%`) | Accessible from Bottom Sheet tab bar (`Layers` · `Systems` · `Learn`) | Opens at `Peek 42%` detent — **camera auto-reframes target into upper 55% of viewport!** | Thumb-zone action chips right above sheet (`Hide`, `Isolate`, `Fade`, `Undo`) |
| **Mobile Landscape** | Full-height Canvas left + compact right slide sheet (`280px`) | Inside sheet tabs | Inside sheet | Slim vertical pill bar on left edge |

### 8.2 Mobile Portrait Wireframe (<768px)

```text
+----------------------------------+
| [Menu]  [Q Search anatomy...]  [M/F] |  Floating header (safe-area-inset-top)
|                                  |
|         3D VIEWPORT              |  Auto-centered in upper visible area
|         (Human Body)             |  when sheet is at Peek (42%)!
|                                  |
|                          [A/P/L] |  Right-thumb floating buttons
|                          [Reset] |  (>=44x44px touch targets)
+----------------------------------+
| ==== (drag handle)               |  Bottom Sheet (Peek 42% shown)
| Sternocleidomastoid (L)   [X]    |  [Hide] [Isolate] [Fade] [Undo]
| Muscle · Neck                    |
| -------------------------------- |
| Overview  |  Clinical  | Links   |
| Flexes and rotates the head...   |
+----------------------------------+
| [Explore] [Systems] [Quiz] [Me]  |  Bottom Tab Bar (safe-area-inset-bottom)
+----------------------------------+
```

### 8.3 Touch Interaction & Mobile-Specific Engineering

- **Gesture Mapping:** 1-finger drag = Orbit · 2-finger pinch = Zoom · 2-finger drag = Pan · Single tap (<6 px drift, <250 ms) = Select · Double tap on structure = Isolate + Frame · Double tap empty space = Reset Frame.
- **No Hover Dependency:** Suppress hover tooltips on `pointerType === 'touch'`; show subtle selection ring immediately on tap.
- **Thin-Vessel Tap Forgiveness:** On touch screens, picking a thin nerve or vessel is frustrating. Implement a **padded screen-space sphere / multi-sample raycast tolerance** (~8–12 px radius around tap point, preferring closest visible thin vessel/nerve hit when clicking directly over narrow structures inside bone/muscle gaps).
- **Safe Area & Dynamic Viewport:** Use `100dvh` (not `100vh`) and CSS `env(safe-area-inset-*)` for iOS notches/home indicators. Set `touch-action: none` on the canvas to stop accidental browser pull-to-refresh or rubber-banding.
- **Camera Offset Framing:** When the mobile Bottom Sheet sits at `42%` height, shift the projection/view offset (`camera.setViewOffset` or target Y offset) so the selected structure centers visually inside the **upper visible 58%** — never hidden behind the sheet!
- **Mobile Asset & Memory Ceiling (iOS Safari Critical!) **[VERIFIED]**:**
  - Typical iOS Safari tab crash threshold: **~256–350 MB total WebGL/Canvas memory** (newer high-RAM iPhones ~500 MB) — breaches cause silent tab reloads without catchable JS errors!
  - **Enforce `mobile` GLB tier** automatically on touch/low-RAM/coarse-pointer devices: lower decimation (~40–60% fewer tris than desktop), `devicePixelRatio` capped at `1.5` (not `3.0`!), textures capped at **1024×1024 KTX2/BasisU (ASTC native on Apple GPUs)** or vertex/PBR uniform materials (avoiding multi-megabyte image textures altogether where clinical shading suffices!).
  - Aggressive **LRU system eviction:** if a mobile user enables all 11 systems simultaneously, prompt gently or stay inside a strict VRAM cap (≤180 MB active WebGL footprint), disposing geometries/materials/textures cleanly (`dispose()`) on unload.

---

## 9. 3D Rendering, Model Loading & Interaction Strategy

### 9.1 Offline Blender → glTF Optimization Pipeline

Raw Z-Anatomy `.blend` files cannot be loaded in browsers (~130–255 MB archives; Sketchfab combined export ~12.4M vertices / 24.1M triangles **[VERIFIED]**). Every release goes through a **scripted, reproducible Blender 4.x + `gltf-transform` pipeline**:

1. **Source Hygiene & Filtering:**
   - Pin exact upstream commit/release SHA + license manifest.
   - Strip non-geometric scene helpers, 3D text labels (`.j` / `.g` label artifacts in Z-Anatomy exports **[VERIFIED]**), cameras, lights, empty hooks, and degenerate insertion markers.
2. **Curve & Modifier Baking (Critical for Vessels & Nerves! **[VERIFIED]**):**
   - glTF does **not** support Blender Curves, live bevel radii, or unapplied Curve/Array modifiers — they silently disappear or throw `IndexError` on export!
   - Script lowers `resolution_u` / bevel resolution cleanly before calling **Convert to Mesh** and applying all modifiers on vascular and nerve collections.
3. **Metadata Preservation (`extras.structure_key`):**
   - Standard Blender glTF exporters sanitize names (replacing spaces, collapsing `.l`/`.r` suffixes) **[VERIFIED]**.
   - Python exporter writes the true immutable `structure_key` and original `za_name` into custom glTF node properties (`object["structure_key"]` → exported via `export_extras=True`).
4. **Adaptive Decimation (System-Specific Ratios):**
   - Generate two tiers per system: **`desktop`** and **`mobile`**.
   - Use **planar/angle-weighted or quadric collapse decimation** with preservation guards on thin tubular vessels/nerves so arteries don't pinch closed or break into floating islands. *(Exact target ratios calibrated during Phase 0 spike!)*
5. **Hierarchy Flattening:**
   - Record containment/parenting metadata into `manifest.json`, then **detach nested child structures to system root** (preserving world transforms). Why? In Three.js, setting `parent.visible = false` hides *every* child even if the user wants to isolate an inner organ or deep nerve **[VERIFIED]**!
6. **Material Consolidation:**
   - Preserve Z-Anatomy's small pool of shared tissue materials (cortical bone, cartilage, skeletal muscle, tendon/ligament, oxygenated artery, deoxygenated vein, nerve, parenchyma, visceral mucosa, lymph, skin envelope) — avoid cloning 4,000 separate identical PBR materials!
7. **Binary Compression (`gltf-transform`):**
   - Run `dedup` → `prune` → `weld` → `quantize` → **`meshopt`** (`EXT_meshopt_compression`) → **KTX2/BasisU** (only if baked normal/AO/albedo maps exist; note procedural/color PBR materials without giant bitmap textures keep VRAM near **zero**!).
   - Verify **Brotli/Gzip** transfer compression is active on R2/Cloudflare edge.
8. **Output Validation:**
   - Automated script outputs `geometry_audit.json` (total tris, mesh count, disconnected parts, bounding boxes, centroids, missing `structure_key`, duplicate IDs, byte sizes) and **fails CI** if any budget threshold or missing-ID check regresses.

### 9.2 Runtime Renderer & Material Architecture

- **Renderer:** `WebGLRenderer` (WebGL 2) via **R3F v9** for MVP stability (`antialias: true`, `ACESFilmicToneMapping`, `outputColorSpace = SRGBColorSpace`, `powerPreference: 'high-performance'`). Abstract custom highlight/fresnel/clipping material helpers behind a small `MaterialManager` interface so a V2 migration to `WebGPURenderer` + **TSL** (with automatic WebGL 2 fallback) touches one module.
- **Lighting Rig (Medical Legibility Over Dramatic Shadows):**
  - 3-point clinical studio rig: neutral-warm key light (front-superior-right), cool-neutral fill light (left), soft rim light (back, separating silhouettes of vessels/ribs), plus low-intensity procedural `<Environment>` HDR/PMREM (lightweight 256px procedural room — **zero multi-MB HDR download**).
  - Avoid harsh pitch-black shadow maps on deep cavities; use subtle baked/cavity AO or hemisphere fill so posterior thoracic/pelvic structures stay readable from every angle.
- **On-Demand Material Cloning:**
  - All resting meshes share ~12–20 base PBR materials. Clone a material *only* when an individual mesh is highlighted, hovered, or individually faded; return it to the shared base reference once cleared **[VERIFIED pattern from `nqwrc/3d-anatomy`]**.

### 9.3 Solving Nested Transparency (The Hardest Anatomy Rendering Problem)

When a student makes Skin (15%), Superficial Muscle (25%), Rib Cage (30%), and Lungs (50%) transparent simultaneously to inspect the heart, **standard Three.js `transparent: true` alpha sorting breaks severely** because WebGL sorts entire meshes by bounding-sphere center — causing outer shells to pop behind inner organs or vanish **[VERIFIED]**.

| Strategy | Visual Quality | Performance Cost | Nested Layer Accuracy | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **Standard Alpha Blending** (`transparent: true`, `depthWrite: false`) | Smooth | Low | **Poor** (severe z-sorting pops on nested body envelopes) | Use only for **one** outer ghost layer (e.g., Ghosted Skin around opaque bones) |
| **Alpha Hashing (`material.alphaHash = true`)** **[VERIFIED]** | Stippled/grainy (smooths nicely with TAA/temporal blend or fine pattern) | **Low** (1 pass, keeps `depthWrite: true`!) | **Excellent** (arbitrary nesting, zero sorting pops!) | **Recommended MVP Default** for multi-layer transparency & "Ghost Others" mode |
| **Weighted Blended OIT** (McGuire & Bavoil) **[VERIFIED]** | Smooth, slight wash-out on 5+ dense overlaps | Medium (MRT accumulation + revealage + composite pass) | Good (approximate order-independence) | **Recommended P1/P2 Quality Upgrade** for Desktop High Mode |
| **Depth Peeling** **[VERIFIED]** | Pixel-perfect smooth glass | High (N full scene passes per frame) | **Exact** | Optional P2/P3 "Snapshot/Presentation" mode on Desktop only; **never mobile** |

### 9.4 Picking / Raycasting Architecture (`three-mesh-bvh`)

Naive `raycaster.intersectObjects(scene.children, true)` over ~3,500–4,900 meshes iterates every mesh and triangle on pointer move — crippling FPS.

**Two-Tier Acceleration Strategy **[VERIFIED]**:**
1. **Tier 1 — Broadphase:** Maintain a flat typed array / coarse BVH of **world-space AABBs** for all currently *visible & pickable* structures (skipping hidden systems, `visible === false`, and faded-out ghost shells below an opacity threshold like `<0.15` so students can click straight *through* transparent skin to pick a rib!).
2. **Tier 2 — Narrowphase (`three-mesh-bvh`):** Build `MeshBVH` per unique geometry **inside a Web Worker** (`GenerateMeshBVHWorker`) after GLB decode so main thread never freezes. Enable `raycaster.firstHitOnly = true`.
3. **Draw-Call Optimization Decision (`BatchedMesh` vs Grouped Meshes):**
   - For MVP, keep per-structure `THREE.Mesh` objects grouped by system with shared materials (~1,500–4,000 meshes → profile real draw calls first!).
   - **If** mobile draw-call profiling exceeds ~15–20 ms/frame, consolidate static same-material structures into **`THREE.BatchedMesh`** (supports `setVisibleAt(id, bool)`, `setColorAt(id, Vector4 RGBA)`, and `three-mesh-bvh` `computeBatchedBoundsTree`!) **[VERIFIED]**. Keep `BatchedMesh` as a **Phase 0/Phase 1 profiling-gated optimization** rather than premature complexity.
4. **Hover Throttling:** Only raycast for hover tooltips on `pointermove` when idle (not during active orbit drag!), throttled via `requestAnimationFrame` (~30–60 Hz max) and disabled entirely on touch devices.

### 9.5 Progressive Loading & Context-Loss Recovery

- **Progressive Tiered Boot:**
  1. `0–1.5s`: Render UI shell + **Skeletal GLB** (smallest, iconic anchor — immediate spatial frame!) + lightweight `manifest.json`.
  2. `1.5–4s`: Stream user's requested default bundle (e.g., Cardiovascular + Major Viscera or Muscular), decoding Meshopt in a **Web Worker**.
  3. On-demand: Load remaining systems (Lymphatic, Nervous, Endocrine, etc.) **only when toggled on or searched**, showing a crisp per-system spinner inside the toggle row — *not* a blocking full-screen loader!
- **Pre-fetch Priority:** Hovering a disabled system row or typing in Search starts a low-priority background prefetch.
- **WebGL Context Loss:** Attach listeners for `webglcontextlost` (`e.preventDefault()`) and `webglcontextrestored`. Show a clean inline banner (*"3D view paused — restoring graphics context…"*) while keeping Inspector/Search/MCQ functional; rebuild GPU resources cleanly on restore.

---

## 10. Performance, Scalability, Accessibility & Compliance

### 10.1 Engineering Performance Budgets **[ASSUMPTION — refine in Phase 0]**

| Metric | Desktop Target (Mid-range laptop / integrated GPU) | Mobile Target (Mid-tier iPhone / Android) | Measurement Gate |
| :--- | :--- | :--- | :--- |
| Initial app JS + CSS (gzipped) | ≤250 KB (code-split Three.js/R3F chunk separately) | ≤250 KB | Vite bundle analyzer in CI |
| 3D core vendor chunk (Three + R3F + Drei + Meshopt) | ≤400 KB gzipped | ≤400 KB gzipped | CI budget alert |
| Initial GLB download (Skeletal anchor) | ≤4 MB Brotli | ≤2 MB Brotli | `geometry_audit.json` CI gate |
| Full Atlas (all 11 gross systems combined) | ≤30–45 MB Brotli | ≤15–22 MB Brotli | `geometry_audit.json` CI gate |
| Active triangle count (all systems visible) | ≤1.2M–2.0M tris | ≤450K–750K tris | `renderer.info.render.triangles` |
| Active WebGL VRAM + JS heap | ≤600 MB | **≤180 MB** (strict safety buffer under iOS Safari's ~256–350 MB kill limit!) **[VERIFIED]** | Remote Safari Web Inspector on real iPhone |
| Frame rate (active orbit) | 60 FPS (≥30 FPS floor w/ all 11 systems) | ≥30 FPS sustained (60 FPS on skeletal/single system) | Performance trace |
| Search API latency (p95) | ≤150 ms | ≤150 ms (incl. debounce) | Backend APM / load test |
| Core Web Vitals (UI shell) | LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 | LCP ≤3.0 s, INP ≤200 ms, CLS ≤0.1 | Lighthouse CI |

### 10.2 Hosting & CDN Scalability Economics **[VERIFIED pricing]**

Binary GLBs dominate bandwidth costs:
- Suppose **50,000 monthly active students** each download ~25 MB average of GLBs (first visits + cache busts) = **1,250 GB (1.25 TB)/month** (and at 500,000 students ≈ **12.5 TB/month**):
  - **Cloudflare R2 + CDN:** Storage (1 GB of versioned GLBs ≈ \$0.015–\$0.0185/mo) + **\$0.00/GB egress** + Class B reads (\$0.36/M) ≈ **<\$5/month even at 12.5 TB/month**!
  - **AWS S3 + CloudFront:** First 1 TB/mo free tier, then ~\$0.085/GB NA/EU (28–41% higher in India/APAC/SA) → at 12.5 TB/month ≈ **~\$980–\$1,400+/month** in egress alone!
- **Backend Scaling:** Stateless Django Ninja API container(s) behind CDN + managed PostgreSQL (read replicas unnecessary until >5k req/sec). Keep DB connections pooled (`PgBouncer`).
- **Offline/PWA (P2):** Service Worker Cache API stores fetched immutable hashed GLBs locally so commuters study offline on trains/planes (with explicit storage quota check and *"Clear cached models"* setting).

### 10.3 WCAG 2.2 AA Accessibility Architecture **[VERIFIED standards]**

A WebGL `<canvas>` is opaque to screen readers. **True compliance requires a Dual-DOM Pattern:**

1. **Hide Raw Canvas From AT:** Mark `<canvas aria-hidden="true">` while giving the surrounding `role="region" aria-label="Interactive 3D human anatomy viewer"` clear context.
2. **Parallel Semantic Structure Tree:** Every loaded anatomical system and structure is mirrored inside the left-rail collapsible `<ul role="tree">` (using React Aria / Radix accessible tree patterns). Keyboard/screen-reader users can browse, hide, isolate, and select *any* of the thousands of structures identically to mouse clickers — focusing a tree node smoothly moves the 3D camera!
3. **SC 2.5.7 — Dragging Movements:** Provide single-click UI buttons (`Rotate Left`, `Rotate Right`, `Tilt Up/Down`, `Zoom +`, `Zoom -`, `Reset`, view presets) plus arrow-key bindings as complete non-drag alternatives to orbiting the canvas.
4. **SC 2.5.8 — Target Size Minimum:** Every interactive control (layer chips, mobile FABs, eye icons, quiz pins) is **≥24×24 CSS px** on desktop and **≥44×44 CSS px** on touch mobile.
5. **SC 2.4.11 & 2.4.13 — Focus Appearance:** Crisp ≥2px solid focus rings with ≥3:1 contrast ratio; never `outline: none` without replacement.
6. **Live Regions (`aria-live="polite"`):** Announce selection changes (*"Selected Right Femur, Skeletal system. Info panel updated."*), layer visibility updates, quiz grades, and loading progress without spamming on every frame.
7. **Reduced Motion (`prefers-reduced-motion: reduce`):** Disable animated camera fly-to arcs (use instant cut transitions) and transition animations.
8. **Colorblind Safety:** Never encode arteries vs veins or correct vs incorrect quiz feedback by color *alone* — always pair with text badges, icons, and distinct line/label semantics.

### 10.4 Security, Privacy & Educational Disclaimers

- **No PHI / No Medical Advice:** Explicit persistent footer/about disclaimer (*"For educational purposes only — not intended for medical diagnosis, treatment, or surgical planning."*).
- **Minimal Personal Data:** Zero account required for Atlas exploration. Registered student accounts store only email/auth hash, display name, quiz logs, and FSRS states — GDPR export/delete self-service built in; **COPPA/FERPA** considerations reviewed before any K–12 or US university classroom rollout.
- **Standard Web Security:** HTTPS-only, strict CSP (allowing `'wasm-unsafe-eval'` only as required for Meshopt WASM decoder!), HTTP-only `SameSite=Lax` session cookies, CSRF protection, rate-limiting on auth/search endpoints, server-side quiz answer checking (never leak `correct_key` in quiz fetch payload!).
- **CC BY-SA No-DRM Rule:** Never apply anti-piracy encryption, signed short-expiry download obfuscation, or license-restrictive ToS over `CC BY-SA 4.0` GLB assets (Section 3.3).

---

## 11. Development Roadmap & Stage Gates

Timeline estimates assume **1–2 full-stack engineers + 1 part-time 3D/Blender technical artist + 1 part-time medical/anatomy SME reviewer** **[ASSUMPTION]**. Adjust calendar weeks proportionally for solo-developer execution.

```mermaid
flowchart LR
    P0["Phase 0: M+F Asset & Reg. Spike (3-4 wks)"] --> G0{"Go / No-Go Gate"}
    G0 -->|"Pass"| P1["Phase 1: Core M+F 3D Viewer (5-6 wks)"]
    G0 -->|"Fail"| P0B["Fallback: BodyParts3D + HuBMAP + BoneHub"]
    P1 --> P2["Phase 2: Backend, Data & Free MVP Launch (6-8 wks)"]
    P2 --> P3["Phase 3: Active Learning & Mobile Polish (4-6 wks)"]
    P3 --> P4["Phase 4: Deep Neuro, Micro Insets & Female Polish (6-8 wks)"]
    P4 --> P5["Phase 5: Community, LMS & Advanced Features (Ongoing)"]
```

### Phase 0 — Dual Male & Female Asset, Registration & Legal Spike (3–4 weeks) **[CRITICAL GATE]**
- **Objective:** Eliminate the #1 project risk before writing product code.
- **Tasks:**
  1. Download pinned Z-Anatomy release, **HuBMAP HRA v2.2 Female**, **BoneHub VHF (143 bones)**, and **DU / SimTK VHF (76 lower-extremity muscles)**; inspect collections, exact structure counts across all 11 systems, units, and upstream license files.
  2. Write headless Blender Python exporter prototype covering **Male Skeletal + 1 Vascular/Nerve region** AND **Female Hybrid Coordinate Registration Spike** (aligning BoneHub VHF skeleton + HuBMAP female organs + DU VHF lower-limb muscles + Z-Anatomy adapted upper-body sample into one unified meter/Y-up frame, explicitly handling VHF's L6 variant!).
  3. Profile exported GLBs in a minimal throwaway browser test page on **desktop Chrome AND a real physical iPhone (Safari Remote Web Inspector)** for load speed, VRAM, draw calls, `alphaHash` transparency, and thin-vessel picking.
  4. Record locked open-source licensing files (`MIT` code + `CC BY-SA 4.0` assets + `CC BY 4.0` authored copy + zero DRM + no modified `TA2.csv`).
- **Exit Gate (Go/No-Go):** Complete inventory JSON for both Male and Female; curve-baked vessels render cleanly without holes; registered female pelvis/organs/skeleton pass anatomical alignment check (no severe clipping/floating organs); compressed skeletal GLB ≤4 MB desktop / ≤2 MB mobile; real iPhone holds steady memory with no tab reload.

### Phase 1 — Static-First Core Dual-Model 3D Workbench (5–6 weeks)
- **Objective:** Deliver a fast, visually disciplined desktop + mobile **Male & Female** 3D explorer running off R2-hosted GLBs + static JSON manifest.
- **Tasks:**
  1. Scaffold React 19 + TypeScript + Vite + Tailwind v4 + Radix UI + Zustand + R3F v9 (MIT licensed).
  2. Run full-body **Male Z-Anatomy** + **Female Hybrid** exports across all gross systems into `desktop` & `mobile` Meshopt GLB bundles + upload to Cloudflare R2.
  3. Implement `AnatomySceneController` (imperative scene graph, `three-mesh-bvh` worker, `MaterialManager`, `alphaHash` transparency, **instant Male ↔ Female switcher preserving camera/system state**, Undo/Redo visibility stack, Peel mode, Layer depth slider, camera presets, URL state sync, `webglcontextlost` recovery).
  4. Build light/dark clinical Workbench UI (desktop 3-panel + mobile Bottom Sheet with camera view offset + provenance/variant badges).
  5. Implement dual-DOM accessible structure tree, keyboard shortcuts, and non-drag SC 2.5.7 controls.
- **Exit Gate:** Real users can switch smoothly between Male & Female bodies, orbit, search (client MiniSearch temporary index), select, hide/isolate/fade, peel layers, and share deep links on desktop and real iOS/Android phones; Lighthouse & WCAG 2.2 AA audit pass on UI shell.

### Phase 2 — Django Backend, Ontology DB & Free MVP Launch (6–8 weeks)
- **Objective:** Replace static JSON with production PostgreSQL-backed API, medical editorial workflow, fuzzy search, and initial Learning Mode — **100% free with zero paywalls**.
- **Tasks:**
  1. Stand up Django 5 + Django Ninja + PostgreSQL 16/17 with Section 6 DDL migrations (incl. `provenance_type` & `anatomical_variant_note`) + OpenAPI → TypeScript client generation.
  2. Ingest cleaned Male + Female structure records, FMA/UBERON crosswalks, relations graph, synonyms, and **seed content** (explicitly license-tagged!). Build Django Admin curation views with `review_status` workflow.
  3. Author **initial high-yield SME-reviewed educational content (`CC BY 4.0`)** for the top ~250–300 core exam structures (including sex-specific male & female reproductive organs + VHF L6 note) before broad public launch — prioritize accuracy over blanketing 4,000 stubs with unverified prose!
  4. Replace client search with `pg_trgm` + FTS API endpoint.
  5. Ship MVP **Learning Mode**: Spatial Pin identification, Name-the-Highlighted-Structure, MCQ quizzes (server-graded), 3 difficulty tiers, guest mode + optional free user accounts (progress persistence).
  6. Publish `/licenses` attribution & open derivative archive page, privacy policy, and educational disclaimer.
- **Exit Gate (MVP Launch):** All P0 functional requirements (including Male + Female parity toggle) pass end-to-end tests; zero broken mesh bindings; real-device mobile Safari soak test passes without reload; medical disclaimer & `CC BY-SA` downloads live.

### Phase 3 — Active Recall, Depth Tools & UX Polish (4–6 weeks)
- **Tasks:**
  - Integrate **FSRS spaced repetition (`ts-fsrs` / backend `fsrs`)** review queue synced to quiz misses and structure bookmarks.
  - Add **Interactive Cross-Section Clipping Planes** (axial/sagittal/coronal) + **2D Collision-Avoided Label Callouts**.
  - Add **Desktop Weighted Blended OIT** quality option (toggleable vs `alphaHash`).
  - Add regional **Guided Study Tours** (e.g., *Brachial Plexus Overview*, *Coronary Circulation*, *Abdominal Retroperitoneum*).
  - Add PWA Service Worker offline GLB caching + storage manager UI.

### Phase 4 — Deep Neuro, Micro-Anatomy Insets & Female Fidelity Upgrade (6–8 weeks)
- **Tasks:**
  - Replace adapted female upper-body placeholders incrementally wherever new open-source/community cadaveric segmentations or Blender sculpting contributions become available (open PR pipeline for anatomists & medical artists!).
  - Add **SPL/NAC Brain Atlas** regional deep-dive module (`3D Slicer License`) for advanced neuroanatomy.
  - Build interactive **2D/SVG (or lightweight GLB) Micro-Anatomy Companion Insets**: Skin strata (epidermis/dermis/hypodermis/glands/follicles), Capillary bed exchange, Nephron, Alveolus, Lymph node.
  - Expand SME-reviewed content coverage toward 1,000+ structures.

### Phase 5 — Community, Scale, Institutional & Advanced Ecosystem (Ongoing)
- **Tasks:**
  - Optional **WebGPU / TSL renderer migration** (progressive enhancement with WebGL 2 fallback).
  - **Educator Studio & LTI 1.3 LMS integration** (free Canvas/Blackboard/Moodle embeds, custom practical exams).
  - **CT/MRI Cross-Section Overlay** (potentially drawing from Visible Human slices / TotalSegmentator `CC BY 4.0` core).
  - **Internationalization (i18n)** (Spanish, French, German, Hindi, Mandarin — prioritizing localized medical nomenclature).
  - Establish optional sustainable open-source funding (grants / university sponsorship / voluntary donations) while keeping the application 100% free and ad-free.

---

## 12. Technical, Legal & Content Risk Register

| ID | Risk Description | Likelihood | Impact | Mitigation / Action Plan | Contingency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| R-01 | **Z-Anatomy ShareAlike / Zenodo License Ambiguity** *(Mitigated by Locked MIT + `CC BY-SA 4.0` Decision)* | Low (mitigated) | High | App code = **MIT**, modified GLBs = **`CC BY-SA 4.0`**, zero DRM, public `/licenses` + derivative download archive. Zero proprietary-vs-copyleft conflict. | Still confirm upstream BodyParts3D/Z-Anatomy credits before public launch. |
| R-02 | **TA2 / OpenStax 2e / StatPearls License Contamination** (`ND` / `NC` restrictions) | Medium | High | Enforce `content_license NOT NULL` in DB; **block StatPearls (`-ND`)**; avoid OpenStax 2e (`-NC`) to preserve future non-profit sponsorship flexibility; never redistribute modified `TA2.csv`. | Purge any non-compliant text; prefer `CC BY 4.0` original SME summaries. |
| R-03 | **Hybrid Female Multi-Source Registration & Anatomical Variant Accuracy** (combining 4 datasets + VHF **6th lumbar vertebra (L6)** donor variant!) | High | High | Phase 0 dedicated Blender registration spike; store `provenance_type` & `anatomical_variant_note` per instance; **explicitly disclose** adapted upper-body meshes and VHF's L6 variant in the Inspector Panel so students learn accurately! | Temporarily mark mis-aligned sub-regions clearly or adjust scaling/re-sculpting before MVP launch; invite open-source anatomical PRs. |
| R-04 | **Missing Microanatomy / Capillaries Expectation Mismatch** | High | Medium | Explicitly frame whole-body viewer as **gross anatomy**; build dedicated Micro-Anatomy Companion Insets (P2) linked from macro structures. | Start with crisp interactive 2D SVG layered cross-sections (fast, lightweight, accessible!). |
| R-05 | **iOS Safari Silent Tab Crashes** (~256–350 MB WebGL cap) | High | High | Separate `mobile` decimated GLB tier; cap `dpr ≤ 1.5`; vertex/procedural PBR over giant bitmap textures (or 1024px KTX2 ASTC); LRU system disposal; real iPhone QA in Phase 0! | Hard mobile cap limiting max simultaneously loaded heavy systems with clear UI notice. |
| R-06 | **Blender Curve/Modifier Export Failures** (missing arteries/nerves, `IndexError`) | High | High | Scripted Blender 4.x exporter converts curves→meshes after tuning bevel resolution, applies modifiers, isolates per-system exports, validates triangle counts vs baseline renders. | Manually clean/re-export failing vascular/nerve sub-collections in Phase 0; log fixes in reproducible Blender patch scripts. |
| R-07 | **Nested Transparency Z-Sorting Artifacts** | High | Medium | Use `alphaHash = true` as MVP default for multi-layer transparency; add Weighted Blended OIT toggle in Desktop P1/P2. | Restrict smooth alpha blending to single outer ghost shell only. |
| R-08 | **Medical Inaccuracy / Outdated Definitions** | Medium | High | `review_status` lifecycle badge; SME review on top 300 exam structures before MVP; user "Report Anatomical Error" button right inside Inspector Panel; FMA/UBERON ID cross-checks. | Temporarily hide/flag disputed structure copy pending SME review. |
| R-09 | **Thin Vessel / Nerve Picking Frustration (esp. Touch)** | Medium | Medium | Screen-space padded picking tolerance on touch devices; `Peel Mode` + `Hide` + `Layer Slider` + searchable tree selection fallback. | Auto-offer "Nearby structures under tap" radial/list picker when multiple thin vessels overlap tap point! |
| R-10 | **Scope Creep ("Build Everything Complete Anatomy Has")** | High | High | Strict P0 MVP boundary (§13); no video library, beating heart sim, AR, or LMS until MVP retention validates demand. | Defer extras into P2–P5 backlog. |
| R-11 | **Low-End Hardware / WebGL Context Loss** | Medium | Medium | Non-blocking WebGL fallback UI (tree + cards + MCQ stay usable); `webglcontextlost` recovery handler; adaptive resolution scaler (`drei` `PerformanceMonitor` pattern). | Offer "Lite Mode" (fewer lights, lower DPR, `alphaHash` off). |
| R-12 | **Z-Anatomy `TA2.csv` / Naming Defects** **[VERIFIED]** | Medium | Low–Medium | Crosswalk names against **FMA** & **UBERON** during ingestion; run automated duplicate/mismatched Latin-English QA checks in CI. | Maintain local curated `corrections.json` overlay applied post-ingestion. |
| R-13 | **Free-App Hosting & Maintenance Sustainability** (zero subscription revenue) | Medium | Medium | Static SPA + **Cloudflare R2** (\$0 egress) + lean single-container Django/Postgres keeps early monthly cost minimal; MIT/`CC BY-SA` posture attracts volunteer/university contributors & grants. | Offer static read-only mirror fallback if API budget drops to \$0; seek educational grants/donations. |

---

## 13. MVP Definition vs. Future Advanced Features

### 13.1 MVP Definition (End of Phase 2 — "Focused, Accurate, Fast, Usable")

The MVP succeeds when a medical, nursing, or biology student can open a URL on a **laptop or phone** and **reliably study and quiz themselves on gross human anatomy in 3D**.

| Included in MVP (P0) | Explicitly Deferred Beyond MVP (P1–P3) |
| :--- | :--- |
| **Both Male & Female** gross anatomy models (Male: Z-Anatomy all 11 systems; Female: **Hybrid open-source assembly** — BoneHub VHF 143 bones + HuBMAP HRA v2.2 organs + DU/SimTK VHF 76 lower-extremity muscles + Z-Anatomy female subset + explicitly tagged registered upper-body structures) | Fully cadaveric-segmented female upper-body muscles/nerves/vessels replacing registered adaptations (Phase 4+ community/open upgrades) |
| Smooth 360° orbit/zoom/pan, standard view presets, non-drag buttons, URL share state | Interactive Cross-Section Clipping Planes & stencil caps (P1/P2) |
| Individual selection, highlighting, paired L/R identity, Hide, Isolate, Ghost/Fade (`alphaHash`), Peel mode, Undo/Redo, Layer Depth slider | 2D auto-placed anatomical pin labels across entire body (P1) |
| Typo-tolerant Search (`pg_trgm` + FTS) with auto-load, auto-reveal, fly-to & highlight | Micro-Anatomy Companion Insets (capillary beds, skin strata, nephron, alveolus, lymph node) (P1/P2) |
| Structured Info Panel with FMA/UBERON links, clickable related structures, license/review badge, & error-report link | **FSRS** spaced-repetition scheduling & long-term review decks (P1) |
| Top **250–300 SME-reviewed core structures** + cleanly flagged concise metadata for remaining structures | Muscle contraction animations, nerve/blood pathway tracers, pathology models (P2/P3) |
| Core **Learning Mode**: Spatial Pin ID, Name-the-Highlighted, & MCQ quizzes across 3 difficulty levels (guest + optional account sync) | Radiology CT/MRI side-by-side sync & AR view (P2/P3) |
| Dedicated Desktop Workbench + Mobile Bottom Sheet UX (`mobile` GLB tier) | Guided interactive narrator/video tours, Educator Studio, LTI 1.3 LMS embeds (P3) |
| WCAG 2.2 AA dual-DOM structure tree, keyboard shortcuts, `aria-live`, reduced motion | Offline PWA GLB caching (P1/P2), WebGPU/TSL upgrade (P2+), multi-language UI (P3) |
| Public `/licenses` page + open `CC BY-SA 4.0` derivative downloads + educational disclaimer | Open-source university sponsorship / grant funding program (app stays 100% free!) |

### 13.2 Measurable MVP Success Metrics

- **Technical Reliability:** ≥99% session load success without WebGL crash across test matrix (desktop Chrome/Firefox/Safari + iPhone Safari + mid-tier Android Chrome). Initial skeletal render **<3 s** on typical broadband, **<5 s** on 4G mobile.
- **Usability:** First-time test students can locate a named deep structure (e.g., *Left Sciatic Nerve* or *Pancreas*) via Search or Layer controls in **<15 seconds** without instruction.
- **Learning Value:** ≥60% of pilot users who complete one quiz start a second quiz or inspect ≥3 linked structures in the same session.
- **Accessibility:** Zero critical/serious automated Axe issues on UI shell + complete keyboard-only task walkthrough (search → select → isolate → read clinical note → answer MCQ).

---

## 14. Evidence Matrix & Open Research Questions

### 14.1 Verified Facts vs. Assumptions vs. Open Questions

| Category | Item | Status | Notes / Source Basis |
| :--- | :--- | :--- | :--- |
| Asset | Z-Anatomy GitHub ecosystem license = `CC BY-SA 4.0`; Zenodo v1.0 (`10.5281/zenodo.4953712`) tagged `CC BY 4.0`, ~130 MB | **[VERIFIED]** | Treat conservatively as `CC BY-SA 4.0` pending legal audit. |
| Asset | Z-Anatomy raw Sketchfab model ~12.4M verts / 24.1M tris; female subset partial (~260–300 structs); no capillaries/skin strata | **[VERIFIED]** | Requires Blender decimation + curve baking + Phase 0 audit. |
| Asset | BodyParts3D v4.0 Is-A >2,200 meshes / Part-Of 1,258 meshes; adult male ONLY ("TARO"); DBCLS updated archive to `CC BY 4.0` (legacy `CC BY-SA 2.1 JP`) | **[VERIFIED]** | Exact ZIP integrity + visual comparison still to run if fallback needed. |
| Asset | HuBMAP HRA v2.0 (65 organs, 1,215+ structs) → v2.2 (71+ objects), VHM/VHF-based, `.glb`, `CC BY 4.0` | **[VERIFIED]** | Verify exact registration offset against Z-Anatomy during Phase 4. |
| Asset | Exact per-system mesh/triangle counts inside current Z-Anatomy Respiratory/Digestive/Urinary collections | **[ASSUMPTION]** | Must be quantified via Phase 0 headless Blender inventory script. |
| Licensing | TA2 = `CC BY-ND 4.0` (terms public domain, no altered files); OpenStax *A&P 2e* = `CC BY-NC-SA 4.0`; StatPearls = `CC BY-NC-ND 4.0`; Wikipedia = `CC BY-SA 4.0`; FMA = `CC BY 4.0`; UBERON = `CC BY 3.0` | **[VERIFIED]** | Counsel confirmation required for exact CC BY-SA separation boundary of app code vs runtime GLBs. |
| Tech | R3F v9 production-stable on React 19; R3F v10 beta; Three.js `r171+` `WebGPURenderer` w/ WebGL 2 fallback; Tailwind v4 CSS-first | **[VERIFIED]** | Re-verify patch versions right before scaffolding. |
| Tech | Meshopt decoder ~20–30 KB vs Draco ~150–250+ KB; Meshopt 3–6× faster mobile decode; compresses morphs/animations | **[VERIFIED]** | Benchmark **actual** anatomy meshes (Meshopt vs Draco) in Phase 0! |
| Tech | iOS Safari ~256–350 MB typical WebGL tab kill limit (newer up to ~500 MB) | **[VERIFIED]** | Must test on oldest target physical iPhone in Phase 0/1. |
| Infra | Cloudflare R2 \$0 egress (\$0.015–\$0.0185/GB-mo storage) vs AWS CloudFront ~\$0.085+/GB | **[VERIFIED]** | Confirm R2 custom domain + Brotli header behavior on `.glb` MIME type (`model/gltf-binary`). |
| Asset | BoneHub VHF (`visible-human-3d-models`): 143 female / 142 male bones (`CC BY 4.0`, VHF includes L6 variant). DU / SimTK (`Sci Data` 2023, `10.1038/s41597-022-01905-2`): 76 VHF/VHM lower-extremity muscles + bones/cartilages/ligaments (`CC BY 4.0`). IT'IS "Ella": free academic only, public web export restricted. | **[VERIFIED]** | Verify exact coordinate alignment & joint fit in Phase 0 Blender spike. |
| Estimates | Timeline weeks (3–4 / 5–6 / 6–8 / 4–6 / 6–8 wks; MVP ~14–19 wks), bundle MB targets (2 MB mobile / 4 MB desktop skeletal), triangle budgets | **[ASSUMPTION]** | Calibrate against Phase 0 real asset metrics and team velocity. |

### 14.2 Decision Status & Remaining Open Questions

**Resolved Stakeholder Decisions (2026-12-30):**
1. **Commercial Model — RESOLVED:** **100% Free Application** (no paywalls, no subscriptions; optimize infrastructure for minimal recurring cost via Cloudflare R2 + lean hosting).
2. **Licensing Posture — RESOLVED (Delegated):** **MIT License** for application code + **`CC BY-SA 4.0`** for Z-Anatomy/modified GLB derivatives (zero DRM, public downloads at `/licenses`) + **`CC BY 4.0`** for original authored educational copy & quizzes. Avoid `-NC` (OpenStax 2e) and block `-ND` (StatPearls).
3. **Male + Female Scope — RESOLVED:** **Both Male AND Female models are mandatory in MVP** — implemented via the **Hybrid Open-Source Female Assembly** (§3.5) with explicit provenance tags and VHF L6 variant labeling.

**Remaining Open Questions (Resolve Before Phase 1 Ends):**
4. **Medical Reviewer Staffing:** Who signs off on the top 250–300 MVP clinical descriptions, sex-specific reproductive notes, VHF L6 variant explanation, and quiz questions (`review_status = 'clinically_reviewed'`)?
5. **Target Minimum Hardware Floor:** What is the oldest phone/browser guaranteed supported (e.g., iPhone 12 / iOS 17 Safari, 4 GB RAM Android Chrome)?
6. **Self-Hosted vs. Managed Backend Hosting:** Preference for low-cost/free-tier-friendly deployment target (e.g., Cloudflare Pages + R2 + Fly.io / Railway / Render + managed Postgres) and primary launch region?
7. **Exact Target Languages:** English + Latin binomial only for MVP, or multilingual nomenclature required from day one?

---

## Appendix A: Developer Handoff Blueprint

> *Blueprint only — **no** files or directories listed below have been created yet.*

### A.1 Proposed Monorepo Structure

```text
anatomy-platform/
├── apps/
│   ├── web/                       # React 19 + TS + Vite + Tailwind v4 + R3F v9
│   │   ├── src/
│   │   │   ├── scene/             # Imperative Three.js engine (zero React reconciler load)
│   │   │   │   ├── AnatomySceneController.ts
│   │   │   │   ├── MaterialManager.ts       # Shared pool + on-demand clone + alphaHash/OIT
│   │   │   │   ├── PickingEngine.ts         # 2-tier AABB + three-mesh-bvh worker
│   │   │   │   ├── CameraRig.ts             # Fly-to easing, view presets, mobile offset
│   │   │   │   └── AssetStreamer.ts         # Meshopt GLB loader + LRU disposal
│   │   │   ├── store/             # Zustand (selection, layers, undo/redo, prefs)
│   │   │   ├── features/          # explorer/, inspector/, search/, quiz/, fsrs/, licenses/
│   │   │   ├── components/        # Accessible Radix-backed UI primitives
│   │   │   └── api/               # openapi-typescript generated client + TanStack Query hooks
│   │   └── public/                # Static icons, manifest, robots (NO giant GLBs in git!)
│   └── api/                       # Django 5 + Django Ninja + PostgreSQL
│       ├── config/                # settings, ASGI/WSGI, urls
│       ├── anatomy/               # models, admin, schemas, search (pg_trgm), ingest cmd
│       ├── learning/              # quizzes, server-side grading, fsrs_card_states
│       ├── accounts/              # auth, bookmarks, saved_views
│       └── tests/
├── pipeline/                      # Offline 3D Build Pipeline (NOT deployed to runtime)
│   ├── blender/                   # export_systems.py, bake_curves.py, decimate_profiles.json
│   ├── optimize/                  # gltf-transform Meshopt/KTX2 scripts + audit.mjs
│   └── data/                      # ontology crosswalk scripts (FMA/UBERON), corrections.json
├── docs/
│   ├── ANATOMY_PLATFORM_DEVELOPMENT_PLAN.md
│   └── licensing/                 # Provenance records, attribution text, FIPAT/counsel notes
└── docker-compose.yml             # Local Postgres 16 + API + optional MinIO (R2 emulator)
```

### A.2 Canonical `asset-manifest.json` Contract

```json
{
  "release_tag": "male-za-1.0.0",
  "sex_model": "male",
  "coordinate_space": { "units": "meters", "up_axis": "+Y", "facing": "+Z" },
  "source_dataset": "Z-Anatomy (derived from BodyParts3D)",
  "license": "CC-BY-SA-4.0",
  "derivative_archive_url": "https://assets.example.org/releases/male-za-1.0.0/source-derivatives.tar",
  "bundles": [
    {
      "bundle_key": "skeletal",
      "system_slug": "skeletal",
      "layer_order": 10,
      "tiers": {
        "desktop": {
          "url": "https://cdn.example.org/v1/male/skeletal.a1b2c3d4.glb",
          "sha256": "<64-hex>",
          "bytes": 3145728,
          "triangles": 240000,
          "meshes": 218
        },
        "mobile": {
          "url": "https://cdn.example.org/v1/male/skeletal-mob.e5f6g7h8.glb",
          "sha256": "<64-hex>",
          "bytes": 1468006,
          "triangles": 98000,
          "meshes": 218
        }
      }
    }
  ],
  "nodes": {
    "bone_femur_r": {
      "concept_slug": "femur",
      "laterality": "right",
      "bundle_key": "skeletal",
      "bbox_min": [-0.17, 0.45, -0.04],
      "bbox_max": [-0.07, 0.91, 0.04],
      "centroid": [-0.12, 0.68, 0.0]
    }
  }
}
```

### A.3 Core REST API Surface (`/api/v1/*`)

| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/releases/active` | Active asset release metadata + CDN bundle URLs | Public |
| `GET` | `/api/v1/systems` | All 11 systems, counts, colors, layer ordering | Public |
| `GET` | `/api/v1/regions` | Region tree + camera presets | Public |
| `GET` | `/api/v1/structures?system=&region=&tier=&page=` | Paginated structure catalog (powers accessible DOM tree) | Public |
| `GET` | `/api/v1/structures/{slug}` | Full educational card, relations graph, synonyms, license/review badge | Public |
| `GET` | `/api/v1/search?q=&system=&limit=20` | Ranked `pg_trgm` + FTS search grouped by concept w/ L/R chips | Public |
| `GET` | `/api/v1/quizzes?system=&region=&difficulty=` | Published quizzes metadata | Public |
| `GET` | `/api/v1/quizzes/{slug}` | Quiz prompt items **without** `correct_key` | Public |
| `POST` | `/api/v1/quizzes/{slug}/submit` | Server-side grading, explanations, optional attempt save | Optional |
| `GET` | `/api/v1/reviews/due` | FSRS due queue | Required |
| `POST` | `/api/v1/reviews/{concept_id}` | Submit rating (`1=Again..4=Easy`), update FSRS state | Required |
| `POST` | `/api/v1/views` / `GET /api/v1/views/{short_code}` | Save/resolve shareable 3D view state | Public/Opt |
| `POST` | `/api/v1/feedback/error-report` | Flag suspected anatomical/labeling error to Django Admin | Public (rate-limited) |

### A.4 Phase 0 Immediate Next Checklist (When Authorized to Start)

1. Download pinned Z-Anatomy source `.blend`, **HuBMAP HRA v2.2 Female**, **BoneHub VHF (143 bones)**, and **DU / SimTK VHF (76 lower-extremity muscles)**; archive SHA-256 + license texts under `docs/licensing/`.
2. Build headless Blender audit script measuring exact counts/tris/curves across all 11 collections (Male + Female).
3. Prototype exporting Male Skeletal + 1 neurovascular region **AND** Female hybrid coordinate alignment (BoneHub + HuBMAP + DU VHF + registered Z-Anatomy upper body, tagging VHF L6 variant!) with `bake_curves.py` + `gltf-transform` (benchmark **Meshopt vs Draco**).
4. Load prototype on a **physical iPhone (Safari Remote Web Inspector)** + mid-range desktop; record real VRAM, FPS, load time, and picking accuracy.
5. Approve or revise Phase 1 budgets before scaffolding `apps/web` and `apps/api`.

---

## References & Primary Sources

- **Z-Anatomy:** GitHub `Z-Anatomy/Models-of-human-anatomy` & `LluisV/Z-Anatomy`; web viewer `https://www.z-anatomy.com`; Zenodo v1.0 record DOI `10.5281/zenodo.4953712`.
- **BodyParts3D (DBCLS / NBDC):** Archive download & license portal `http://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html`; community mirror `https://github.com/Kevin-Mattheus-Moerman/BodyParts3D`.
- **Open Anatomy Project (BWH / Harvard Medical School SPL):** `https://www.openanatomy.org`.
- **HuBMAP Human Reference Atlas (HRA):** `https://humanatlas.io`; 3D Reference Object Library `https://github.com/hubmapconsortium/ccf-3d-reference-object-library`.
- **Open3DModel / AnatomyTOOL:** `https://anatomytool.org/open3dmodel-learn`.
- **Visible Human Project (NLM) & BoneHub:** NIH NLM VHP release notes; Hugging Face BoneHub `visible-human-3d-models` (`CC BY 4.0`, 143 F / 142 M bones).
- **DU / SimTK Visible Human Musculoskeletal (Lower Extremity & Pelvis):** Andreassen et al., *Scientific Data* 10, 34 (2023), `doi:10.1038/s41597-022-01905-2` (`CC BY 4.0`; `https://simtk.org/projects/3d-vh-geometry`, `https://digitalcommons.du.edu/visiblehuman/`).
- **IT'IS Foundation Virtual Population ("Ella"):** `https://itis.swiss/virtual-population/overview/` (academic research only — public web redistribution restricted).
- **TotalSegmentator:** Univ. Hospital Basel repository & Zenodo release (`CC BY 4.0` core dataset).
- **Zygote Media Group / Zygote Body:** Commercial licensing & web tier documentation (`zygote.com`, `zygotebody.com`).
- **Community Three.js Z-Anatomy Reference Pipelines:** `https://github.com/nqwrc/3d-anatomy` (flattening hierarchies, `extras.za_name`, shared materials); `https://github.com/Nurkan1/Anatria-3D` (Z-Anatomy structural & female-subset inventory audit).
- **Competitor Official Sources:** Complete Anatomy (Elsevier), Visible Body Suite (`visiblebody.com`), BioDigital Human (`biodigital.com`), Primal Pictures (`primalpictures.com` / `anatomy.tv`), Kenhub, TeachMeAnatomy.
- **Ontologies & Content Licenses:** Creative Commons `CC BY-SA 4.0` legal code & FAQ; OpenStax *Anatomy & Physiology 2e* (`openstax.org`, `CC BY-NC-SA 4.0`) vs 1st ed. (`CC BY 4.0`); StatPearls NCBI (`CC BY-NC-ND 4.0`); TA2 FIPAT (`CC BY-ND 4.0`); SNOMED International licensing (`snomed.org`).
- **Web 3D, Backend, Search, SRS & Cloud Pricing:** React Three Fiber v9/v10 (`pmnd.rs`), Three.js `WebGPURenderer`/`BatchedMesh`/`alphaHash` (`threejs.org`), `three-mesh-bvh`, `gltf-transform` (`gltf-transform.dev`), Tailwind CSS v4 (`tailwindcss.com`), Django / Django Ninja / PostgreSQL `pg_trgm`, `ts-fsrs` (Open Spaced Repetition), WCAG 2.2 AA (`w3.org`), Cloudflare R2 pricing (`cloudflare.com`), AWS S3/CloudFront pricing references.
