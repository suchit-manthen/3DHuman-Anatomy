# Licensing & Attribution Manifest

This project is **100% free** and separates licensing cleanly by layer so that
students, educators, and developers can use, share, and improve every part without
legal ambiguity or DRM restrictions.

| Layer | License | Notes |
| --- | --- | --- |
| Application Source Code (`apps/web`, `apps/api`, `pipeline/`) | **MIT License** | Free to use, modify, and self-host. |
| Original Educational Copy & Quiz Banks (`CC BY 4.0`) | **CC BY 4.0** | Credit *Open Anatomy Learning Platform*. |
| Built-in Procedural 3D Anatomy Models (`apps/web/src/scene/proceduralBody.ts`) | **MIT License** | Anatomically proportioned runtime geometry shipped for zero-dependency exploration. |
| External Z-Anatomy Derivatives (when exported via `pipeline/`) | **CC BY-SA 4.0** | Credit Z-Anatomy (Gauthier Kervyn, Lluís Vinent) and BodyParts3D (DBCLS). No DRM; publish derivative GLBs publicly. |
| External HuBMAP Human Reference Atlas Organs (`pipeline/`) | **CC BY 4.0** | Credit HuBMAP Consortium / Human Reference Atlas (`humanatlas.io`). |
| External BoneHub Visible Human Female Bones (`pipeline/`) | **CC BY 4.0** | Credit BoneHub / NLM Visible Human Project (note donor's 6th lumbar vertebra L6 anatomical variant). |
| External DU / SimTK Visible Human Lower-Extremity Muscles (`pipeline/`) | **CC BY 4.0** | Credit Andreassen et al., *Scientific Data* 10, 34 (2023), `doi:10.1038/s41597-022-01905-2`. |
| Anatomical Ontology IDs | `FMA` (`CC BY 4.0`) & `UBERON` (`CC BY 3.0`) | Individual TA2 English/Latin terms are public domain; modified TA2 database files are NOT redistributed. |

## Excluded Sources
- **StatPearls** (`CC BY-NC-ND 4.0`): Excluded because `-ND` forbids creating flashcards, summaries, or quizzes.
- **OpenStax *Anatomy & Physiology 2e*** (`CC BY-NC-SA 4.0`): Avoided in favor of `CC BY 4.0` content so non-profit sponsorships/grants remain possible.
- **IT'IS Virtual Population ("Ella")**: Excluded from public web redistribution per license restrictions.
- **Visible Korean / Chinese Visible Human**: Excluded pending institutional licensing.

## Educational Disclaimer
This platform is intended strictly for **educational purposes**. It is not a medical
device and must not be used for clinical diagnosis, treatment, or surgical planning.
