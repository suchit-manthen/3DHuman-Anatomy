import type { SexModel, SystemSlug } from "./types";

export interface HdOrganEntry {
  /** Stable key for this HD model entry (e.g. "heart", "brain", "kidney_l", "lungs") */
  id: string;
  /** Human-readable display title shown in the Deep Dive Studio HD badge */
  title: string;
  /** Primary anatomical system */
  system: SystemSlug;
  /** Public URL served from apps/web/public/models/ */
  url: string;
  /** Source sex cohort represented by this reference organ */
  sex: SexModel | "both";
  /** Atlas concept slugs (from concepts.ts) that upgrade to this HD model */
  conceptSlugs: string[];
  /** Atlas manifest organ_id values that upgrade to this HD model */
  organIds: string[];
  /** Optional regex strings (case-insensitive) for matching multi-part atlas organ_ids */
  matchPatterns?: string[];
  /** Total triangle count after lossless Draco compression */
  triangleCount: number;
  /** Number of named internal sub-structure meshes */
  structureCount: number;
  /** Compressed GLB file size in KB */
  compressedKB: number;
  /** Exact upstream NIH HRA digital object ID + version (for attribution & provenance) */
  sourceRef: string;
  /** Exact upstream attribution string */
  credit: string;
  /** Strict SPDX license identifier */
  license: "CC-BY-4.0" | "CC-BY-SA-4.0";
  /** Highlight summary of internal sub-structures revealed in HD mode */
  highlights: string;
}

/**
 * Curated registry of standalone CC BY 4.0 NIH Human Reference Atlas (HuBMAP)
 * high-detail multi-part GLBs (losslessly Draco-compressed, 100% original
 * sub-structure geometry preserved).
 *
 * Strictly separate from male/ (CC BY-SA 4.0) whole-body bundles.
 * Every URL points to a verified GLB under apps/web/public/models/.
 */
export const HD_ORGANS: HdOrganEntry[] = [
  {
    id: "heart",
    title: "Heart (4 Valves, Septum & Papillary Muscles)",
    system: "cardiovascular",
    url: "/models/lessons/heart_hra_detail.glb",
    sex: "male",
    conceptSlugs: ["heart"],
    organIds: ["heart", "left_ventricle", "right_ventricle", "left_atrium", "right_atrium"],
    matchPatterns: ["^(vh_m_)?(heart|left_cardiac_atrium|right_cardiac_atrium|left_ventricle|right_ventricle|mitral_valve|tricuspid_valve|aortic_valve|pulmonary_valve|interventricular_septum|papillary_muscle)"],
    triangleCount: 163321,
    structureCount: 14,
    compressedKB: 415.2,
    sourceRef: "ref-organ/heart-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Complete 4-valve apparatus (mitral, tricuspid, aortic, pulmonary), interventricular septum, all 5 papillary muscles, and 4 chambers.",
  },
  {
    id: "heart_female",
    title: "Female Heart (4 Valves, Septum & Papillary Muscles)",
    system: "cardiovascular",
    url: "/models/hd/heart_female_hra.glb",
    sex: "female",
    conceptSlugs: ["heart"],
    organIds: [
      "heart",
      "left_atrium",
      "right_atrium",
      "left_ventricle",
      "right_ventricle",
      "vh_f_left_ventricle",
      "vh_f_right_ventricle",
      "vh_f_left_cardiac_atrium",
      "vh_f_right_cardiac_atrium",
    ],
    matchPatterns: ["^(vh_f_)?(heart|left_cardiac_atrium|right_cardiac_atrium|left_ventricle|right_ventricle|mitral_valve|tricuspid_valve|aortic_valve|pulmonary_valve|interventricular_septum|papillary_muscle)"],
    triangleCount: 85914,
    structureCount: 14,
    compressedKB: 241.2,
    sourceRef: "ref-organ/heart-female/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.3",
    license: "CC-BY-4.0",
    highlights: "Visible Human Female complete 4-valve apparatus, interventricular septum, all 5 papillary muscles, and 4 chambers.",
  },
  {
    id: "brain",
    title: "Brain (Allen Human Brain Atlas Parcellation)",
    system: "nervous",
    url: "/models/hd/brain_hra.glb",
    sex: "both",
    conceptSlugs: ["cerebrum", "cerebellum", "brainstem"],
    organIds: ["brain", "cerebrum", "cerebellum", "brainstem", "midbrain_l", "midbrain_r"],
    matchPatterns: ["^(allen_.*|frontal_lobe|parietal_lobe|temporal_lobe|occipital_lobe|cerebell|brainstem|corpus_callosum|hippocampus|amygdala|thalamus|caudate|putamen|globus_pallidus|pons|medulla_oblongata)"],
    triangleCount: 656266,
    structureCount: 283,
    compressedKB: 2495.1,
    sourceRef: "ref-organ/brain-male/v1.4",
    credit: "NIH Human Reference Atlas (HuBMAP) / Allen Human Brain Atlas v1.4",
    license: "CC-BY-4.0",
    highlights: "283 parcellated cortical gyri, deep basal ganglia (caudate, putamen, globus pallidus), claustrum, basal forebrain, and limbic nuclei.",
  },
  {
    id: "lung",
    title: "Lungs (Bronchopulmonary Segments & Hila)",
    system: "respiratory",
    url: "/models/hd/lung_hra.glb",
    sex: "both",
    conceptSlugs: ["lungs"],
    organIds: [
      "lungs",
      "left_lung",
      "right_lung",
      "superior_lobe_of_right_lung",
      "middle_lobe_of_right_lung",
      "inferior_lobe_of_right_lung",
      "superior_lobe_of_left_lung",
      "inferior_lobe_of_left_lung",
    ],
    matchPatterns: ["(superior|middle|inferior)_lobe_of_(left|right)_lung", "bronchopulmonary_segment", "(?:lobar|segmental|intermediate)_bronchus"],
    triangleCount: 224749,
    structureCount: 58,
    compressedKB: 820.3,
    sourceRef: "ref-organ/lung-male/v1.4",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.4",
    license: "CC-BY-4.0",
    highlights: "All 58 bronchopulmonary segments, pulmonary hila, lobar divisions, and segmental bronchi.",
  },
  {
    id: "liver",
    title: "Liver (Couinaud Segments & Porta Hepatis)",
    system: "digestive",
    url: "/models/hd/liver_hra.glb",
    sex: "both",
    conceptSlugs: ["liver"],
    organIds: ["liver", "caudate_lobe_of_liver", "quadrate_lobe_of_liver"],
    matchPatterns: ["segment_of_liver", "(?:segment|lobe|surface|area|impression|capsule)_of_liver", "^liver$"],
    triangleCount: 60369,
    structureCount: 26,
    compressedKB: 184.1,
    sourceRef: "ref-organ/liver-male/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2",
    license: "CC-BY-4.0",
    highlights: "Complete hepatic capsule, bare area, porta hepatis, caudate lobe, Couinaud functional segments, and visceral impressions.",
  },
  {
    id: "kidney_l",
    title: "Left Kidney (Cortex, Pyramids & Papillae)",
    system: "renal",
    url: "/models/hd/kidney_l_hra.glb",
    sex: "both",
    conceptSlugs: [],
    organIds: ["kidney_l", "left_kidney", "renal_pelvis_l", "renal_cortex_l", "renal_columns_l", "fibrous_capsule_of_kidney_l", "hilum_of_kidney_l"],
    matchPatterns: ["^vh_[mf]_.*kidney_l", "(?:kidney|renal_(?:cortex|columns?|pelvis|pyramid_\\d+|papilla_\\d+))_l$", "^kidney_l$"],
    triangleCount: 83692,
    structureCount: 22,
    compressedKB: 251.7,
    sourceRef: "ref-organ/kidney-male-left/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Outer cortex, renal columns, medullary pyramids, individual renal papillae (a–i), hilum, and fibrous capsule.",
  },
  {
    id: "kidney_r",
    title: "Right Kidney (Cortex, Pyramids & Papillae)",
    system: "renal",
    url: "/models/hd/kidney_r_hra.glb",
    sex: "both",
    conceptSlugs: ["kidney"],
    organIds: ["kidney_r", "right_kidney", "kidney", "renal_pelvis_r", "renal_cortex_r", "renal_columns_r", "fibrous_capsule_of_kidney_r", "hilum_of_kidney_r"],
    matchPatterns: ["^vh_[mf]_.*kidney_r", "(?:kidney|renal_(?:cortex|columns?|pelvis|pyramid_\\d+|papilla_\\d+))_r$", "^kidney_r$"],
    triangleCount: 84088,
    structureCount: 24,
    compressedKB: 256.7,
    sourceRef: "ref-organ/kidney-male-right/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Outer cortex, renal columns, medullary pyramids, individual renal papillae (a–j), hilum, and fibrous capsule.",
  },
  {
    id: "spleen",
    title: "Spleen (Hilum & Visceral Surfaces)",
    system: "lymphatic",
    url: "/models/hd/spleen_hra.glb",
    sex: "both",
    conceptSlugs: ["spleen"],
    organIds: ["spleen"],
    matchPatterns: ["surface_of_spleen", "impression_of_spleen", "hilum_of_spleen"],
    triangleCount: 16872,
    structureCount: 5,
    compressedKB: 47.5,
    sourceRef: "ref-organ/spleen-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Splenic hilum and distinct diaphragmatic, gastric, renal, and colic visceral surfaces.",
  },
  {
    id: "pancreas",
    title: "Pancreas (Head, Uncinate, Neck, Body & Tail)",
    system: "digestive",
    url: "/models/hd/pancreas_hra.glb",
    sex: "both",
    conceptSlugs: ["pancreas"],
    organIds: ["pancreas"],
    matchPatterns: ["pancreas$"],
    triangleCount: 38930,
    structureCount: 5,
    compressedKB: 112.6,
    sourceRef: "ref-organ/pancreas-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Segmented head, uncinate process, neck, body, and tail of the pancreas.",
  },
  {
    id: "spinal_cord",
    title: "Spinal Cord (All 30 Segments C1–S5)",
    system: "nervous",
    url: "/models/hd/spinal_cord_hra.glb",
    sex: "both",
    conceptSlugs: ["spinal-cord"],
    organIds: [
      "spinal_cord",
      "anterior_horn_of_spinal_cord",
      "posterior_horn_of_spinal_cord",
      "white_matter_of_spinal_cord",
    ],
    matchPatterns: ["spinal_cord"],
    triangleCount: 16358,
    structureCount: 30,
    compressedKB: 87.3,
    sourceRef: "ref-organ/spinal-cord-male/v1.1",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1",
    license: "CC-BY-4.0",
    highlights: "Complete segmental spinal cord from C1–C8 cervical, T1–T12 thoracic, L1–L5 lumbar, to S1–S5 sacral segments.",
  },
  {
    id: "thymus",
    title: "Thymus (Left & Right Lobes)",
    system: "lymphatic",
    url: "/models/hd/thymus_hra.glb",
    sex: "both",
    conceptSlugs: ["thymus"],
    organIds: ["thymus", "left_lobe_of_thymus", "right_lobe_of_thymus"],
    matchPatterns: ["thymus"],
    triangleCount: 2730,
    structureCount: 2,
    compressedKB: 10.9,
    sourceRef: "ref-organ/thymus-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Paired left and right mediastinal thymic lobes.",
  },
  {
    id: "prostate",
    title: "Prostate (Zonal Anatomy, Ducts & Seminal Vesicles)",
    system: "reproductive",
    url: "/models/hd/prostate_hra.glb",
    sex: "male",
    conceptSlugs: ["prostate"],
    organIds: ["prostate", "ejaculatory_duct_l", "ejaculatory_duct_r", "seminal_gland_l", "seminal_gland_r"],
    matchPatterns: ["prostate", "seminal_vesicle", "prostatic_utricle"],
    triangleCount: 224676,
    structureCount: 18,
    compressedKB: 491.6,
    sourceRef: "ref-organ/prostate-male/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2",
    license: "CC-BY-4.0",
    highlights: "Peripheral, transition & central zones, paired prostatic ducts, ejaculatory duct, utricle, seminal colliculus, and vas deferens.",
  },
  {
    id: "small_intestine",
    title: "Small Intestine (Duodenal Parts, Jejunum & Ileum)",
    system: "digestive",
    url: "/models/hd/small_intestine_hra.glb",
    sex: "both",
    conceptSlugs: ["small-intestine"],
    organIds: ["small_intestine", "duodenum", "jejunum", "ileum"],
    matchPatterns: ["^(duodenum|jejunum|ileum|small_intestine)"],
    triangleCount: 33524,
    structureCount: 10,
    compressedKB: 110.1,
    sourceRef: "ref-organ/small-intestine-male/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2",
    license: "CC-BY-4.0",
    highlights: "Superior/descending/horizontal/ascending duodenum, duodenal ampulla, sphincter of Oddi, papilla of Santorini, jejunum, and terminal ileum.",
  },
  {
    id: "large_intestine",
    title: "Large Intestine (Cecum, Appendix, Colon & Rectum)",
    system: "digestive",
    url: "/models/hd/large_intestine_hra.glb",
    sex: "both",
    conceptSlugs: ["large-intestine"],
    organIds: [
      "large_intestine",
      "ascending_colon",
      "transverse_colon",
      "descending_colon",
      "sigmoid_colon",
      "cecum",
      "caecum",
      "rectum",
      "appendix",
    ],
    matchPatterns: ["(ascending|transverse|descending|sigmoid)_colon", "flexure_of_colon", "ileocecal_valve", "vermiform_appendix"],
    triangleCount: 34178,
    structureCount: 10,
    compressedKB: 116.9,
    sourceRef: "ref-organ/large-intestine-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / Stony Brook Univ. v1.3",
    license: "CC-BY-4.0",
    highlights: "Cecum, vermiform appendix, ileocecal valve, ascending/transverse/descending/sigmoid colon, hepatic & splenic flexures, and rectum.",
  },
  {
    id: "urinary_bladder",
    title: "Urinary Bladder (Trigone, Orifices & Detrusor Dome)",
    system: "renal",
    url: "/models/hd/urinary_bladder_hra.glb",
    sex: "both",
    conceptSlugs: ["urinary-bladder"],
    organIds: ["urinary_bladder"],
    matchPatterns: ["(?:^|_)(?:urinary_bladder|(?:neck|trigone|fundus)_of_bladder)"],
    triangleCount: 10073,
    structureCount: 6,
    compressedKB: 34.0,
    sourceRef: "ref-organ/urinary-bladder-male/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2",
    license: "CC-BY-4.0",
    highlights: "Internal trigone, bilateral ureteral orifices, bladder neck smooth muscle, dome, and base.",
  },
  {
    id: "eye_l",
    title: "Left Eye (Retina, Macula, Iris & Schlemm's Canal)",
    system: "nervous",
    url: "/models/hd/eye_l_hra.glb",
    sex: "both",
    conceptSlugs: [],
    organIds: [
      "anterior_chamber_of_eyeball_l",
      "anterior_chamber_of_eyeball_r",
      "suspensory_ligament_of_eyeball_l",
      "suspensory_ligament_of_eyeball_r",
      "eyeball_l",
      "eyeball_r",
      "cornea_l",
      "cornea_r",
      "iris_l",
      "iris_r",
      "lens_l",
      "lens_r",
    ],
    matchPatterns: ["(?:^|_)(?:eyeball|retina|macula_lutea|optic_disc|schlemm|ciliary_body)(?:_|$)"],
    triangleCount: 346625,
    structureCount: 23,
    compressedKB: 1472.2,
    sourceRef: "ref-organ/eye-male-left/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Ultra-high-detail retina, fovea, macula lutea, optic disc, iris, trabecular meshwork, Schlemm's canal, ciliary muscle, cornea, and chambers.",
  },
  {
    id: "larynx",
    title: "Larynx (Thyroid, Cricoid & Arytenoid Cartilages)",
    system: "respiratory",
    url: "/models/hd/larynx_hra.glb",
    sex: "both",
    conceptSlugs: ["larynx"],
    organIds: ["larynx", "thyroid_cartilage", "cricoid_cartilage", "epiglottis"],
    matchPatterns: ["^(?:larynx|epiglottis|(?:arytenoid|cricoid|epiglottic|corniculate|thyroid)_cartilage(?:_[lr])?)$"],
    triangleCount: 13238,
    structureCount: 7,
    compressedKB: 46.3,
    sourceRef: "ref-organ/larynx-male/v1.1",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1",
    license: "CC-BY-4.0",
    highlights: "Thyroid, cricoid, epiglottic, paired arytenoid, and paired corniculate laryngeal cartilages.",
  },
  {
    id: "trachea",
    title: "Trachea (Cartilage Rings & Carina)",
    system: "respiratory",
    url: "/models/hd/trachea_hra.glb",
    sex: "both",
    conceptSlugs: ["trachea"],
    organIds: ["trachea", "carina"],
    matchPatterns: ["^trachea$|^tracheal_cartilage|^carina$"],
    triangleCount: 44042,
    structureCount: 3,
    compressedKB: 107.9,
    sourceRef: "ref-organ/trachea-male/v1.1",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1",
    license: "CC-BY-4.0",
    highlights: "Membranous tracheal wall, C-shaped hyaline cartilage rings, and tracheal bifurcation (carina).",
  },
  {
    id: "knee_l",
    title: "Left Knee Joint (Meniscus, Condyles & Cruciate Entheses)",
    system: "articular",
    url: "/models/hd/knee_l_hra.glb",
    sex: "both",
    conceptSlugs: [],
    organIds: [
      "articular_capsule_of_knee_joint_l",
      "articular_capsule_of_knee_joint_r",
      "transverse_ligament_of_knee_l",
      "transverse_ligament_of_knee_r",
    ],
    matchPatterns: ["knee_joint|meniscus|cruciate_enthesis"],
    triangleCount: 22892,
    structureCount: 20,
    compressedKB: 80.4,
    sourceRef: "ref-organ/knee-male-left/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2",
    license: "CC-BY-4.0",
    highlights: "Meniscus, articular cartilage, intercondylar fossa, ACL & PCL entheses, femoral condyles, and epicondyles.",
  },
  {
    id: "lymph_node",
    title: "Lymph Node (Follicles, Sinus & Micro-Vasculature)",
    system: "lymphatic",
    url: "/models/hd/lymph_node_hra.glb",
    sex: "both",
    conceptSlugs: ["lymph-nodes"],
    organIds: ["lymph_node", "lymph_nodes"],
    matchPatterns: ["(?:^|_)lymph_nodes?(?:_|$)|afferent_lymphatic|paracortex|(?:^|_)nodes(?:_[lr])?$"],
    triangleCount: 254663,
    structureCount: 7,
    compressedKB: 752.8,
    sourceRef: "ref-organ/lymph-node-male/v1.4",
    credit: "NIH Human Reference Atlas (HuBMAP) / Yao Lab v1.4",
    license: "CC-BY-4.0",
    highlights: "Afferent/efferent lymphatics, fibrous capsule, cortical follicles, paracortex, medulla, and 131k-tri internal blood vasculature.",
  },
  {
    id: "blood_vasculature",
    title: "Micro-Vasculature (Retinal, Ciliary, Ophthalmic & Visceral)",
    system: "cardiovascular",
    url: "/models/hd/blood_vasculature_hra.glb",
    sex: "both",
    conceptSlugs: [],
    organIds: ["blood_vasculature"],
    matchPatterns: ["central_retinal_(artery|vein)|ophthalmic_(artery|vein)|ciliary_artery"],
    triangleCount: 416512,
    structureCount: 106,
    compressedKB: 1339.0,
    sourceRef: "ref-organ/blood-vasculature-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "106 fine arterial & venous branches including central retinal, ophthalmic, long posterior ciliary, and mesenteric vessels.",
  },
  {
    id: "uterus",
    title: "Uterus (Fundus, Body, Cervix & Os)",
    system: "reproductive",
    url: "/models/hd/uterus_hra.glb",
    sex: "female",
    conceptSlugs: ["uterus"],
    organIds: ["uterus", "body_of_uterus", "cervix_of_uterus"],
    matchPatterns: ["uterus|cervix|cervical_os|cornua"],
    triangleCount: 40950,
    structureCount: 11,
    compressedKB: 110.2,
    sourceRef: "ref-organ/uterus-female/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.2",
    license: "CC-BY-4.0",
    highlights: "Fundus, body, cornua, anterior & posterior walls, lower uterine segment, cervix, internal/external os, and cervicovaginal junction.",
  },
  {
    id: "fallopian_tube",
    title: "Uterine Tube (Fimbriae, Infundibulum, Ampulla & Isthmus)",
    system: "reproductive",
    url: "/models/hd/fallopian_l_hra.glb",
    sex: "female",
    conceptSlugs: [],
    organIds: [
      "uterine_tube_l",
      "uterine_tube_r",
      "ampulla_of_uterine_tube_l",
      "ampulla_of_uterine_tube_r",
      "fimbriae_of_uterine_tube_l",
      "fimbriae_of_uterine_tube_r",
    ],
    matchPatterns: ["fallopian|uterine_tube|fimbriae"],
    triangleCount: 18281,
    structureCount: 4,
    compressedKB: 53.0,
    sourceRef: "ref-organ/fallopian-tube-female-left/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.2",
    license: "CC-BY-4.0",
    highlights: "Detailed fimbriae, infundibulum, fertilization ampulla, and isthmus of the uterine tube.",
  },
  {
    id: "mammary_gland",
    title: "Mammary Gland (Lobes, Lactiferous Ducts & Ligaments)",
    system: "integumentary",
    url: "/models/hd/mammary_l_hra.glb",
    sex: "female",
    conceptSlugs: ["mammary-gland"],
    organIds: ["body_of_breast_l", "body_of_breast_r", "mammary_gland_l", "mammary_gland_r"],
    matchPatterns: ["breast|mammary|lactiferous|areola"],
    triangleCount: 270791,
    structureCount: 8,
    compressedKB: 771.4,
    sourceRef: "ref-organ/mammary-gland-female-left/v1.1",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.1",
    license: "CC-BY-4.0",
    highlights: "Mammary lobes, main lactiferous ducts & sinuses, Cooper's suspensory ligaments, areolar tubercles, nipple, and adipose stroma.",
  },
  {
    id: "pelvis",
    title: "Male Pelvis (Compact & Spongy Bone, Sacrum & Coccyx)",
    system: "skeletal",
    url: "/models/hd/pelvis_hra.glb",
    sex: "male",
    conceptSlugs: ["pelvis"],
    organIds: ["hip_bone_l", "hip_bone_r", "sacrum", "coccyx", "pelvis"],
    matchPatterns: ["^(?:vh_m_)?(?:ilium|ischium|pubis)_(?:compact|spongy)_bone_[lr]$"],
    triangleCount: 73862,
    structureCount: 14,
    compressedKB: 219.0,
    sourceRef: "ref-organ/pelvis-male/v1.3",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3",
    license: "CC-BY-4.0",
    highlights: "Separate compact cortical shell and trabecular spongy bone for ilium, ischium, and pubis (L/R), plus sacrum and coccyx.",
  },
  {
    id: "main_bronchus",
    title: "Main Bronchi (L/R Airways & Hyaline Cartilages)",
    system: "respiratory",
    url: "/models/hd/main_bronchus_hra.glb",
    sex: "both",
    conceptSlugs: [],
    organIds: ["left_main_bronchus", "right_main_bronchus"],
    matchPatterns: ["^(?:vh_m_)?(?:left|right)_main_bronchus$", "cartilage_of_the_main_bronchus"],
    triangleCount: 6023,
    structureCount: 4,
    compressedKB: 29.5,
    sourceRef: "ref-organ/main-bronchus-male/v1.1",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1",
    license: "CC-BY-4.0",
    highlights: "Left and right primary (main) bronchi with dedicated bronchial hyaline cartilage rings.",
  },
  {
    id: "palatine_tonsil",
    title: "Palatine Tonsil (Lymphoid Crypts)",
    system: "lymphatic",
    url: "/models/hd/palatine_tonsil_hra.glb",
    sex: "both",
    conceptSlugs: [],
    organIds: ["palatine_tonsil_l", "palatine_tonsil_r"],
    matchPatterns: ["palatine_tonsil"],
    triangleCount: 17202,
    structureCount: 1,
    compressedKB: 46.7,
    sourceRef: "ref-organ/palatine-tonsil-male-left/v1.2",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2",
    license: "CC-BY-4.0",
    highlights: "High-detail pharyngeal lymphoid palatine tonsil surface morphology.",
  },
  {
    id: "placenta",
    title: "Full-Term Placenta (Chorionic, Basal Plates & Umbilical Vessels)",
    system: "reproductive",
    url: "/models/hd/placenta_hra.glb",
    sex: "female",
    conceptSlugs: [],
    organIds: ["placenta", "umbilical_cord"],
    matchPatterns: ["placenta|chorionic_plate|basal_plate"],
    triangleCount: 188361,
    structureCount: 8,
    compressedKB: 429.9,
    sourceRef: "ref-organ/placenta-full-term-female/v1.1",
    credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.1",
    license: "CC-BY-4.0",
    highlights: "Basal and chorionic plates, amnion, umbilical cord, paired umbilical arteries, umbilical vein, and 75k-tri placental vascular tree.",
  },
];

export const HD_ORGAN_MAP: Record<string, HdOrganEntry> = Object.fromEntries(
  HD_ORGANS.map((entry) => [entry.id, entry])
);

const COMPILED_PATTERNS = HD_ORGANS.map((entry) => ({
  entry,
  regexes: (entry.matchPatterns ?? []).map((p) => new RegExp(p, "i")),
}));

function matchesSex(entry: HdOrganEntry, sex?: SexModel): boolean {
  if (!sex || entry.sex === "both") return true;
  return entry.sex === sex;
}

/**
 * Finds the best standalone HD multi-part NIH HRA model matching a selected
 * atlas organ (by exact organId, curated conceptSlug, or sub-structure pattern).
 */
export function findHdOrganForSelection(
  selection: {
    organId: string;
    system?: SystemSlug;
    curatedSlug?: string;
    displayName?: string;
  },
  sex?: SexModel
): HdOrganEntry | undefined {
  const idLower = selection.organId.toLowerCase();
  const slugLower = selection.curatedSlug?.toLowerCase();

  // 1. Exact organId match (respecting sex cohort first, then fallback to "both")
  for (const entry of HD_ORGANS) {
    if (!matchesSex(entry, sex)) continue;
    if (entry.organIds.includes(idLower)) return entry;
  }

  // 2. Regex pattern match on organId (guard eye_l from vessels, lymph_node to lymphatic)
  const isVessel = /_(?:artery|vein)(?:_[lr])?$/.test(idLower);
  for (const { entry, regexes } of COMPILED_PATTERNS) {
    if (!matchesSex(entry, sex)) continue;
    if (entry.id === "eye_l" && isVessel) continue;
    if (entry.id === "lymph_node" && selection.system && selection.system !== "lymphatic") continue;
    if (regexes.some((re) => re.test(idLower))) return entry;
  }

  // 3. Curated conceptSlug match (system-scoped to prevent cross-system vessel/ligament leaks)
  if (slugLower) {
    if (slugLower === "kidney" && (!selection.system || selection.system === "renal") && idLower.endsWith("_l")) {
      return HD_ORGAN_MAP["kidney_l"];
    }
    for (const entry of HD_ORGANS) {
      if (!matchesSex(entry, sex)) continue;
      if (selection.system && entry.system !== selection.system) continue;
      if (entry.conceptSlugs.includes(slugLower)) return entry;
    }
  }

  return undefined;
}

/**
 * Convenience predicate indicating whether a given atlas organ has a
 * standalone HD multi-part NIH HRA upgrade available.
 */
export function hasHdUpgrade(
  organId: string,
  curatedSlug?: string,
  sex?: SexModel
): boolean {
  return findHdOrganForSelection({ organId, curatedSlug }, sex) !== undefined;
}
