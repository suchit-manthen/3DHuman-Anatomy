# Corpus Atlas — Open 3D Human Anatomy Learning Platform

A **100% free**, open-source, interactive 3D human anatomy learning workbench designed for biology, medical, nursing, and allied-health students.

## Real Medically Segmented Male & Complete Female 3D Datasets
Corpus Atlas ships with real, Draco-compressed, individually selectable 3D anatomical structures across two strictly on-disk license-separated reference datasets (zero procedural primitive mannequins):

- **Male Whole-Body Atlas (`apps/web/public/models/male/`, `CC BY-SA 4.0`)** — **3,478 real organs** across 12 per-system GLB bundles sourced from **Z-Anatomy / BodyParts3D** (335 bones & teeth, 353 joints/ligaments, 1,110 muscles, 640 vessels & heart chambers, 525 brain/nerve structures, plus respiratory, digestive, renal, reproductive, endocrine, lymphatic, and regional anatomy).
- **Complete Whole-Body Female Atlas (3,621 structures across all 13 systems)** — Spatially aligns authentic **NIH HuBMAP Human Reference Atlas (HRA v1.5 Visible Human Female, `CC BY 4.0`)** female pelvis, C1–L6 spine (including the documented **Lumbar vertebra L6** donor variant), reproductive system, simplified mammary/breast anatomy, and detailed renal structures with female-proportioned shared whole-body systems (`Z-Anatomy`, `CC BY-SA 4.0`) at runtime, keeping `public/models/female/` (`CC BY 4.0`) and `public/models/male/` (`CC BY-SA 4.0`) strictly separate on disk with per-structure provenance badges.

## Key Features
- **High-Visibility Amber-Gold Selection & X-Ray Outline** — Luminous amber-gold PBR highlights paired with a crisp X-ray silhouette outline so even tiny carpal bones, vertebrae, nerves, and tracheal rings pop unmistakably in Light and Dark modes.
- **Crisp Floating Quick-Info Card + Animated Split-Screen Deep-Dive Studio** — Single-clicking any bone, muscle, vessel, nerve, or organ opens a compact floating card with concise textbook takeaways (*Gray's Anatomy*, *Moore's Clinically Oriented Anatomy*, *Netter's Atlas*, *TA2*). Clicking **Deep Dive** smoothly isolates and floats the 3D specimen on the **right half** (with pauseable gentle rotation and free drag inspection) while a structured textbook study sheet glides in on the **left half** with a **← Back to Full Body** button (`Escape` shortcut).
- **Interactive "How It Works" System Process Slideshows** — Step-by-step guided organ-by-organ slideshows starting with the **Respiratory System** (Nasal Cavity → Pharynx/Larynx → Trachea → Bronchi → Lungs/Alveoli → Diaphragm) plus **Cardiovascular**, **Digestive**, **Nervous**, **Urinary/Renal**, and **Female Reproductive** systems, complete with automatic camera flight, vivid organ highlighting, glass-ghosted surroundings, Prev/Next/Auto-Play controls, and 1-click Micro-Anatomy Insets.
- **Silky-Smooth 60 FPS On-Demand Engine** — `frameloop="demand"` (0% idle GPU drain), one-shot baked studio `ContactShadows`, adaptive drag quality (pauses N8AO & scales DPR while actively orbiting, snapping crisp on release), throttled hover raycasts, and idle-chunked non-blocking `three-mesh-bvh` indexing.
- **Layer Exploration, Virtual Dissection & Learning Mode** — Per-system visibility/opacity/solo controls, `[Muscles Only | + Investing Fascia]` toggle, Global Layer Depth slider, Peel-on-Click, Undo/Redo, Axial/Sagittal/Coronal Cross-Section clipping, SVG Leader-Line Labels, typo-tolerant `Ctrl+K` Search, Spatial Pin & MCQ Quizzes, and `ts-fsrs` spaced repetition.
- **Desktop, Compact Laptop (`>=1024px`) & Mobile Ergonomics** — Full dual-panel clinical workbench down to `1024px` laptops, tablet drawers, mobile canvas-first bottom sheet, Light/Dark clinical themes, and WCAG 2.2 AA accessibility.

## Quick Start (Frontend — Works Standalone or Connected to API)
```powershell
cd apps/web
npm install
npm run dev
```
Open `http://127.0.0.1:5173/`. To connect live Django search & quiz submission in PowerShell:
```powershell
$env:VITE_API_BASE_URL = "http://127.0.0.1:8000/api/v1"
npm --prefix apps/web run dev -- --port 5173 --host 127.0.0.1
```

## Quick Start (Backend — Django 5.2 + Django Ninja)
```powershell
cd apps/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_anatomy
python manage.py runserver 127.0.0.1:8000
```
To use **PostgreSQL 16 + `pg_trgm`**, run `docker compose up` from the repo root.

## Asset Pipeline
```powershell
cd pipeline
npm install
cd ..
node pipeline/scripts/fetch_assets.mjs
node pipeline/scripts/optimize_female_skin.mjs
node pipeline/scripts/generate_catalog.mjs
node --test pipeline/tests/validate_bundles.test.mjs
```

## Licensing
- **Application Source Code:** MIT License (`LICENSE`)
- **Male 3D Meshes:** `CC BY-SA 4.0` (Z-Anatomy / BodyParts3D, see `apps/web/public/models/LICENSE` & `NOTICE`)
- **Female Native Meshes:** `CC BY 4.0` (NIH HuBMAP Human Reference Atlas v1.5)
- **Original Authored Copy & Quizzes:** `CC BY 4.0` (`docs/licensing/ATTRIBUTION.md`)

## Educational Disclaimer
For **educational purposes only**. Not a medical device; do not use for clinical diagnosis, treatment, or surgical planning.
