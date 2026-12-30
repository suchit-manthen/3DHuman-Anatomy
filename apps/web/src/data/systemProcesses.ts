import type { MicroInsetSlug, SexModel, SystemSlug } from "./types";

export interface ProcessSlide {
  id: string;
  stageLabel: string;
  title: string;
  organId: string;
  femaleOrganId?: string;
  highlightOrganIds: string[];
  femaleHighlightOrganIds?: string[];
  visibleSystems: SystemSlug[];
  ghostOthers?: boolean;
  summary: string;
  mechanismBullets: string[];
  clinicalTip?: string;
  microInset?: MicroInsetSlug;
}

export interface SystemProcessDeck {
  id: string;
  title: string;
  shortTitle: string;
  system: SystemSlug;
  accentHex: string;
  preferredSex?: SexModel;
  subtitle: string;
  slides: ProcessSlide[];
}

export function resolveProcessSlideTargets(
  slide: ProcessSlide,
  sex: SexModel
): { focusOrganId: string; highlightOrganIds: string[] } {
  if (sex === "female") {
    return {
      focusOrganId: slide.femaleOrganId ?? slide.organId,
      highlightOrganIds: slide.femaleHighlightOrganIds ?? slide.highlightOrganIds,
    };
  }
  return {
    focusOrganId: slide.organId,
    highlightOrganIds: slide.highlightOrganIds,
  };
}

export const SYSTEM_PROCESSES: SystemProcessDeck[] = [
  {
    id: "respiratory",
    title: "Respiratory System — How Breathing & Gas Exchange Work",
    shortTitle: "Respiratory",
    system: "respiratory",
    accentHex: "#4E82A8",
    subtitle: "Follow inspired oxygen step-by-step from nasal filtration through the bronchial tree to alveolar exchange and the diaphragm.",
    slides: [
      {
        id: "resp-nasal",
        stageLabel: "1. Nasal Entry",
        title: "Air Filtration, Warming & Humidification",
        organId: "mucosa_of_nasal_cavity",
        highlightOrganIds: ["mucosa_of_nasal_cavity"],
        visibleSystems: ["skeletal", "respiratory"],
        ghostOthers: true,
        summary: "Inspired air enters the nasal cavity, where vascular turbinate mucosa warms it to body temperature and traps dust.",
        mechanismBullets: [
          "Turbulent airflow across nasal conchae maximizes mucosal contact",
          "Mucociliary lining traps inhaled particulates and pathogens",
          "Humidifies dry ambient air to ~100% saturation before reaching delicate alveoli",
        ],
        clinicalTip: "Bypassing nasal conditioning (mouth breathing or intubation) rapidly dries lower airway secretions.",
      },
      {
        id: "resp-pharynx",
        stageLabel: "2. Pharynx & Larynx",
        title: "Airway Routing & Glottic Protection",
        organId: "nasopharynx",
        highlightOrganIds: ["nasopharynx", "oropharynx", "laryngopharynx"],
        visibleSystems: ["skeletal", "respiratory"],
        ghostOthers: true,
        summary: "Air passes posteriorly through nasopharynx, oropharynx, and laryngopharynx into the laryngeal voice box.",
        mechanismBullets: [
          "Pharynx serves as a muscular crossroads shared by air and swallowed food",
          "During swallowing, the epiglottis seals the laryngeal inlet to prevent aspiration",
          "Vocal folds regulate airflow velocity and generate phonation on exhalation",
        ],
      },
      {
        id: "resp-trachea",
        stageLabel: "3. Trachea",
        title: "Cartilage-Reinforced Windpipe Conduit",
        organId: "trachea",
        highlightOrganIds: ["trachea"],
        visibleSystems: ["skeletal", "respiratory"],
        ghostOthers: true,
        summary: "The trachea conducts air downward through the neck and superior mediastinum without collapsing under negative pressure.",
        mechanismBullets: [
          "16–20 C-shaped hyaline cartilage rings keep the lumen permanently open",
          "Ciliated pseudostratified epithelium sweeps mucus upward (mucociliary escalator)",
          "Splits at the carina (T4–T5) — a sensitive cough-reflex trigger zone",
        ],
        clinicalTip: "Carinal irritation triggers the body's strongest protective cough reflex.",
      },
      {
        id: "resp-bronchi",
        stageLabel: "4. Bronchial Tree",
        title: "Main, Lobar & Segmental Distribution",
        organId: "right_main_bronchus",
        highlightOrganIds: [
          "right_main_bronchus",
          "left_main_bronchus",
          "right_superior_lobar_bronchus",
          "left_superior_lobar_bronchus",
          "right_inferior_lobar_bronchus",
          "left_inferior_lobar_bronchus",
        ],
        visibleSystems: ["skeletal", "respiratory"],
        ghostOthers: true,
        summary: "Primary bronchi divide repeatedly into lobar and segmental bronchi, channeling air evenly into every pulmonary lobe.",
        mechanismBullets: [
          "23 generations of branching expand total cross-sectional area dramatically",
          "Smooth muscle walls adjust airway resistance via sympathetic/parasympathetic tone",
          "Right main bronchus is wider, shorter, and more vertical than the left",
        ],
      },
      {
        id: "resp-lungs",
        stageLabel: "5. Lungs & Alveoli",
        title: "Pulmonary Lobes & O₂ / CO₂ Gas Exchange",
        organId: "superior_lobe_of_right_lung",
        highlightOrganIds: [
          "superior_lobe_of_right_lung",
          "middle_lobe_of_right_lung",
          "inferior_lobe_of_right_lung",
          "superior_lobe_of_left_lung",
          "inferior_lobe_of_left_lung",
        ],
        visibleSystems: ["skeletal", "respiratory", "cardiovascular"],
        ghostOthers: true,
        summary: "Inside ~300 million alveoli, oxygen diffuses into pulmonary capillaries while carbon dioxide exits to be exhaled.",
        mechanismBullets: [
          "Blood–air barrier (~0.5 µm thin) drives rapid passive diffusion down pressure gradients",
          "Hemoglobin binds O₂ in pulmonary capillaries and returns oxygenated blood to left atrium",
          "Surfactant reduces surface tension so alveoli stay inflated between breaths",
        ],
        microInset: "alveolus",
      },
      {
        id: "resp-diaphragm",
        stageLabel: "6. Diaphragm Pump",
        title: "Negative-Pressure Ventilation Mechanics",
        organId: "diaphragm",
        highlightOrganIds: ["diaphragm"],
        visibleSystems: ["skeletal", "respiratory", "muscular"],
        ghostOthers: true,
        summary: "The dome-shaped diaphragm contracts downward (~75% of quiet breathing work), expanding thoracic volume so air rushes in.",
        mechanismBullets: [
          "Phrenic nerve (C3–C5) fires → diaphragm flattens → intrathoracic pressure drops below atmospheric",
          "Pleural fluid couples chest wall expansion directly to elastic lung inflation",
          "Quiet exhalation is passive: diaphragm relaxes and elastic lung recoil pushes CO₂-rich air out",
        ],
      },
    ],
  },
  {
    id: "cardiovascular",
    title: "Cardiovascular System — How Blood Circulates",
    shortTitle: "Cardiovascular",
    system: "cardiovascular",
    accentHex: "#B5383E",
    subtitle: "Trace one red blood cell through venous return, right-heart pumping, lung oxygenation, left-heart ejection, and systemic arteries.",
    slides: [
      {
        id: "cv-venae-cavae",
        stageLabel: "1. Venous Return",
        title: "Deoxygenated Return via Venae Cavae",
        organId: "superior_vena_cava",
        highlightOrganIds: ["superior_vena_cava", "inferior_vena_cava_thoracic_part"],
        visibleSystems: ["skeletal", "cardiovascular"],
        ghostOthers: true,
        summary: "Oxygen-depleted blood from head, arms, trunk, and legs converges into the superior and inferior venae cavae.",
        mechanismBullets: [
          "Low-pressure venous flow aided by skeletal muscle pumps and one-way venous valves",
          "Superior vena cava drains above the diaphragm; inferior vena cava drains below",
          "Both empty directly into the smooth-walled posterior right atrium",
        ],
      },
      {
        id: "cv-right-heart",
        stageLabel: "2. Right Heart",
        title: "Right Atrium → Tricuspid → Right Ventricle",
        organId: "right_ventricle",
        highlightOrganIds: ["right_atrium", "right_ventricle"],
        visibleSystems: ["skeletal", "cardiovascular"],
        ghostOthers: true,
        summary: "The SA node triggers atrial contraction, filling the crescent-shaped right ventricle for low-pressure lung ejection.",
        mechanismBullets: [
          "Tricuspid valve snaps shut during systole to prevent backward flow into the atrium",
          "Right ventricle pumps at ~25/8 mmHg — gentle enough to protect delicate lung capillaries",
        ],
      },
      {
        id: "cv-pulmonary",
        stageLabel: "3. Pulmonary Loop",
        title: "Pulmonary Trunk to Lung Capillaries",
        organId: "pulmonary_trunk",
        highlightOrganIds: ["pulmonary_trunk", "right_pulmonary_artery", "left_pulmonary_artery"],
        visibleSystems: ["cardiovascular", "respiratory"],
        ghostOthers: true,
        summary: "Blood exits through the pulmonary valve into left and right pulmonary arteries to pick up oxygen in the lungs.",
        mechanismBullets: [
          "Only arteries in adults carrying deoxygenated blood",
          "Freshly oxygenated blood returns via four pulmonary veins to the left atrium",
        ],
        microInset: "alveolus",
      },
      {
        id: "cv-left-heart",
        stageLabel: "4. Left Heart",
        title: "Left Atrium → Mitral → Left Ventricle",
        organId: "left_ventricle",
        highlightOrganIds: ["left_atrium", "left_ventricle"],
        visibleSystems: ["skeletal", "cardiovascular"],
        ghostOthers: true,
        summary: "Oxygenated blood enters the thick-walled left ventricle — the powerhouse generating systemic blood pressure.",
        mechanismBullets: [
          "Myocardium is ~3× thicker than the right ventricle to overcome systemic vascular resistance",
          "Mitral (bicuspid) valve + papillary muscles seal against ~120 mmHg systolic pressure",
        ],
      },
      {
        id: "cv-aorta",
        stageLabel: "5. Systemic Aorta",
        title: "Aortic Arch & Body-Wide Arterial Distribution",
        organId: "ascending_aorta",
        highlightOrganIds: ["ascending_aorta", "thoracic_aorta", "abdominal_aorta"],
        visibleSystems: ["skeletal", "cardiovascular"],
        ghostOthers: true,
        summary: "Blood surges through the aortic valve into the elastic aorta, branching to brain, heart, viscera, and limbs.",
        mechanismBullets: [
          "Coronary arteries fill from aortic root sinuses primarily during ventricular diastole",
          "Elastic recoil converts pulsatile heartbeats into smooth continuous capillary flow",
        ],
      },
      {
        id: "cv-capillaries",
        stageLabel: "6. Micro-Exchange",
        title: "Systemic Capillary Nutrient & Gas Delivery",
        organId: "abdominal_aorta",
        highlightOrganIds: ["abdominal_aorta", "inferior_vena_cava_abdominal_part"],
        visibleSystems: ["cardiovascular"],
        ghostOthers: true,
        summary: "Arterioles feed single-cell-thick capillary beds where O₂ and glucose enter tissues and CO₂ enters venules.",
        mechanismBullets: [
          "Precapillary sphincters dynamically route blood toward active organs and muscles",
          "Venules merge back into veins to restart the continuous closed loop",
        ],
        microInset: "capillary-bed",
      },
    ],
  },
  {
    id: "digestive",
    title: "Digestive System — How Food Becomes Nutrients",
    shortTitle: "Digestive",
    system: "digestive",
    accentHex: "#A66E51",
    subtitle: "Follow mechanical breakdown, enzymatic digestion, nutrient absorption, and water recovery along the GI tract.",
    slides: [
      {
        id: "dig-oral",
        stageLabel: "1. Oral Ingestion",
        title: "Mastication & Salivary Enzyme Breakdown",
        organId: "tongue",
        highlightOrganIds: ["tongue", "parotid_gland_r", "parotid_gland_l"],
        visibleSystems: ["skeletal", "digestive"],
        ghostOthers: true,
        summary: "Teeth and tongue crush food into a lubricated bolus while salivary amylase begins starch digestion immediately.",
        mechanismBullets: [
          "Parotid, submandibular, and sublingual glands secrete ~1–1.5 L saliva/day",
          "Tongue elevates against hard palate to initiate the voluntary swallowing phase",
        ],
      },
      {
        id: "dig-esophagus",
        stageLabel: "2. Esophagus",
        title: "Peristaltic Conduit to the Stomach",
        organId: "oesophagus",
        highlightOrganIds: ["oesophagus"],
        visibleSystems: ["skeletal", "digestive"],
        ghostOthers: true,
        summary: "Coordinated wave-like muscular contractions propel the bolus ~25 cm through the diaphragm at T10.",
        mechanismBullets: [
          "Upper third is skeletal muscle; lower third is autonomic smooth muscle",
          "Lower esophageal sphincter relaxes to admit food and prevents acid reflux",
        ],
      },
      {
        id: "dig-stomach",
        stageLabel: "3. Stomach",
        title: "Acid Bath, Churning & Protein Digestion",
        organId: "stomach",
        highlightOrganIds: ["stomach"],
        visibleSystems: ["skeletal", "digestive"],
        ghostOthers: true,
        summary: "Gastric juices (pH ~1.5–2) kill microbes, unfold proteins, and activate pepsin while churning food into liquid chyme.",
        mechanismBullets: [
          "Thick alkaline mucus barrier shields the stomach wall from self-digestion",
          "Pyloric sphincter meters small bursts of chyme into the duodenum",
        ],
      },
      {
        id: "dig-hepatobiliary",
        stageLabel: "4. Liver & Pancreas",
        title: "Bile Emulsification & Pancreatic Enzymes",
        organId: "liver",
        highlightOrganIds: ["liver", "pancreas", "bile_duct"],
        visibleSystems: ["digestive"],
        ghostOthers: true,
        summary: "Bile salts from liver/gallbladder emulsify fats while pancreatic bicarbonate neutralizes acid and digests all macronutrients.",
        mechanismBullets: [
          "Pancreatic amylase, lipase, and proteases pour into the descending duodenum",
          "Hepatic portal vein carries absorbed nutrients straight to the liver for processing",
        ],
      },
      {
        id: "dig-small-intestine",
        stageLabel: "5. Small Intestine",
        title: "Villi & Microvilli Nutrient Absorption",
        organId: "jejunum",
        highlightOrganIds: ["duodenum", "jejunum"],
        visibleSystems: ["digestive"],
        ghostOthers: true,
        summary: "Over 90% of carbohydrates, amino acids, fats, vitamins, and minerals are absorbed across folded mucosal villi.",
        mechanismBullets: [
          "Circular folds, villi, and brush-border microvilli multiply absorptive surface area >600×",
          "Glucose & amino acids enter capillaries; dietary lipids enter lymphatic lacteals",
        ],
      },
      {
        id: "dig-colon",
        stageLabel: "6. Large Intestine",
        title: "Water Recovery, Electrolytes & Microbiome",
        organId: "transverse_colon",
        highlightOrganIds: ["ascending_colon", "transverse_colon", "descending_colon", "sigmoid_colon"],
        visibleSystems: ["digestive"],
        ghostOthers: true,
        summary: "The colon reclaims water and electrolytes while commensal gut flora synthesize Vitamin K and short-chain fatty acids.",
        mechanismBullets: [
          "Ascending → transverse → descending → sigmoid colon compact waste smoothly",
          "Haustral churning maximizes water reabsorption before storage in rectum",
        ],
      },
    ],
  },
  {
    id: "nervous",
    title: "Nervous System — How Signals Travel Body-Wide",
    shortTitle: "Nervous",
    system: "nervous",
    accentHex: "#C59F36",
    subtitle: "Trace a voluntary motor command from the cerebral cortex through brainstem and spinal cord to peripheral muscles.",
    slides: [
      {
        id: "neuro-cortex",
        stageLabel: "1. Motor Cortex",
        title: "Voluntary Command Planning & Initiation",
        organId: "precentral_gyrus_r",
        highlightOrganIds: ["precentral_gyrus_r", "precentral_gyrus_l", "superior_frontal_gyrus_r"],
        visibleSystems: ["skeletal", "nervous"],
        ghostOthers: true,
        summary: "Upper motor neurons in the precentral gyrus fire electrical impulses mapped somatotopically to specific body regions.",
        mechanismBullets: [
          "Left motor cortex controls right-sided body movement (and vice versa)",
          "Hand and facial muscles occupy disproportionately large cortical territory for fine control",
        ],
      },
      {
        id: "neuro-callosum",
        stageLabel: "2. Interhemispheric",
        title: "Bilateral Integration via Corpus Callosum",
        organId: "corpus_callosum",
        highlightOrganIds: ["corpus_callosum", "hypothalamus"],
        visibleSystems: ["nervous"],
        ghostOthers: true,
        summary: "Over 200 million myelinated axons in the corpus callosum coordinate sensory and motor activity between hemispheres.",
        mechanismBullets: [
          "Enables smooth bimanual tasks and unified perception across both visual fields",
          "Adjacent hypothalamus coordinates autonomic balance and endocrine signals",
        ],
      },
      {
        id: "neuro-brainstem",
        stageLabel: "3. Brainstem",
        title: "Pyramidal Decussation & Vital Centers",
        organId: "medulla_oblongata_r",
        highlightOrganIds: ["midbrain_r", "midbrain_l", "medulla_oblongata_r", "medulla_oblongata_l"],
        visibleSystems: ["skeletal", "nervous"],
        ghostOthers: true,
        summary: "Descending motor tracts cross the midline in the lower medulla while autonomic nuclei pace breathing and heart rate.",
        mechanismBullets: [
          "~85–90% of corticospinal fibers cross at the pyramidal decussation",
          "Houses cranial nerve nuclei controlling eye motion, swallowing, and facial expression",
        ],
      },
      {
        id: "neuro-spinal",
        stageLabel: "4. Spinal Cord",
        title: "Spinal Relay & Local Reflex Arcs",
        organId: "anterior_horn_of_spinal_cord",
        highlightOrganIds: ["anterior_horn_of_spinal_cord", "posterior_horn_of_spinal_cord"],
        visibleSystems: ["skeletal", "nervous"],
        ghostOthers: true,
        summary: "Upper motor neurons synapse onto lower motor neurons in the anterior horn while posterior horns receive sensory feedback.",
        mechanismBullets: [
          "Rapid spinal reflexes (e.g., withdrawal from heat) fire before brain awareness",
          "31 paired spinal nerve roots exit systematically through intervertebral foramina",
        ],
      },
      {
        id: "neuro-peripheral",
        stageLabel: "5. Peripheral Nerves",
        title: "High-Speed Execution via Sciatic & Plexuses",
        organId: "sciatic_nerve_r",
        highlightOrganIds: ["sciatic_nerve_r", "sciatic_nerve_l", "vagus_nerve_x_r"],
        visibleSystems: ["skeletal", "nervous"],
        ghostOthers: true,
        summary: "Myelinated peripheral nerves conduct action potentials at up to 120 m/s to trigger muscle contraction at motor endplates.",
        mechanismBullets: [
          "Saltatory conduction jumps node-to-node along Schwann-cell myelin sheaths",
          "Acetylcholine release across the neuromuscular junction triggers instant fiber shortening",
        ],
      },
    ],
  },
  {
    id: "renal",
    title: "Urinary System — How Blood Is Filtered",
    shortTitle: "Urinary",
    system: "renal",
    accentHex: "#A66A38",
    subtitle: "Follow blood filtration from the kidney cortex through nephrons, renal pelvis, ureters, and urinary bladder.",
    slides: [
      {
        id: "ren-kidney",
        stageLabel: "1. Filtration",
        title: "Glomerular Filtration in Kidney Cortex",
        organId: "kidney_r",
        femaleOrganId: "renal_cortex_r",
        highlightOrganIds: ["kidney_r", "kidney_l"],
        femaleHighlightOrganIds: ["renal_cortex_r", "renal_cortex_l", "fibrous_capsule_of_kidney_r", "fibrous_capsule_of_kidney_l"],
        visibleSystems: ["skeletal", "renal", "cardiovascular"],
        ghostOthers: true,
        summary: "Kidneys receive ~20% of resting cardiac output, filtering water, urea, and ions across ~2 million microscopic nephrons.",
        mechanismBullets: [
          "Glomerulus filters small solutes while keeping blood cells and large proteins inside plasma",
          "Tubules selectively reabsorb 99% of water, glucose, and essential electrolytes",
        ],
        microInset: "nephron",
      },
      {
        id: "ren-pelvis",
        stageLabel: "2. Collection",
        title: "Medullary Pyramids to Renal Pelvis",
        organId: "renal_pelvis_r",
        femaleOrganId: "hilum_of_kidney_r",
        highlightOrganIds: ["renal_pelvis_r", "renal_pelvis_l"],
        femaleHighlightOrganIds: ["hilum_of_kidney_r", "hilum_of_kidney_l", "renal_columns_r", "renal_columns_l"],
        visibleSystems: ["renal"],
        ghostOthers: true,
        summary: "Concentrated urine drips from medullary papillae into minor and major calyces converging in the funnel-shaped renal pelvis.",
        mechanismBullets: [
          "Countercurrent multiplier in Loop of Henle concentrates urine to conserve water",
          "Antidiuretic hormone (ADH) fine-tunes final collecting-duct water reabsorption",
        ],
      },
      {
        id: "ren-ureters",
        stageLabel: "3. Ureter Transport",
        title: "Peristaltic Propulsion Down the Ureters",
        organId: "ureter_r",
        femaleOrganId: "ureteric_orifice_r",
        highlightOrganIds: ["ureter_r", "ureter_l"],
        femaleHighlightOrganIds: ["ureteric_orifice_r", "ureteric_orifice_l"],
        visibleSystems: ["skeletal", "renal"],
        ghostOthers: true,
        summary: "Smooth-muscle peristaltic waves actively push urine downward every ~15–20 seconds — independent of gravity.",
        mechanismBullets: [
          "Oblique entry into bladder wall acts as a one-way flap valve preventing upward reflux",
          "Three physiological constrictions are classic sites where renal stones pause",
        ],
      },
      {
        id: "ren-bladder",
        stageLabel: "4. Bladder Storage",
        title: "Distensible Storage & Controlled Release",
        organId: "urinary_bladder",
        femaleOrganId: "fundus_of_bladder_dome",
        highlightOrganIds: ["urinary_bladder", "urethra"],
        femaleHighlightOrganIds: ["fundus_of_bladder_dome", "fundus_of_bladder_base", "neck_of_bladder"],
        visibleSystems: ["skeletal", "renal"],
        ghostOthers: true,
        summary: "Transitional urothelium stretches comfortably to hold ~300–500 mL before coordinated detrusor contraction empties the bladder.",
        mechanismBullets: [
          "Sympathetic tone relaxes detrusor during filling; parasympathetic S2–S4 triggers emptying",
          "Voluntary external urethral sphincter (pudendal nerve) maintains continence",
        ],
      },
    ],
  },
  {
    id: "female-reproductive",
    title: "Female Reproductive System — Ovulation to Gestation",
    shortTitle: "Female Repro",
    system: "reproductive",
    accentHex: "#B15D7B",
    preferredSex: "female",
    subtitle: "Explore real NIH Human Reference Atlas female pelvic, uterine, ovarian, and mammary anatomy step by step.",
    slides: [
      {
        id: "fem-ovary-tube",
        stageLabel: "1. Oocyte Capture",
        title: "Fimbriae & Uterine (Fallopian) Tube",
        organId: "ampulla_of_uterine_tube_l",
        femaleOrganId: "ampulla_of_uterine_tube_l",
        highlightOrganIds: ["ampulla_of_uterine_tube_l", "ampulla_of_uterine_tube_r", "fimbriae_of_uterine_tube_l", "fimbriae_of_uterine_tube_r"],
        femaleHighlightOrganIds: ["ampulla_of_uterine_tube_l", "ampulla_of_uterine_tube_r", "fimbriae_of_uterine_tube_l", "fimbriae_of_uterine_tube_r"],
        visibleSystems: ["skeletal", "reproductive"],
        ghostOthers: true,
        summary: "Finger-like fimbriae sweep an ovulated oocyte into the ampulla — the primary site of fertilization.",
        mechanismBullets: [
          "Ciliated epithelial cells and gentle tubal peristalsis transport the embryo toward the uterus",
          "Ampulla is the widest, longest lateral segment of the uterine tube",
        ],
      },
      {
        id: "fem-uterus",
        stageLabel: "2. Uterine Body",
        title: "Endometrial Implantation & Myometrial Support",
        organId: "body_of_uterus",
        femaleOrganId: "body_of_uterus",
        highlightOrganIds: ["body_of_uterus", "fundus_of_uterus"],
        femaleHighlightOrganIds: ["body_of_uterus", "fundus_of_uterus", "anterior_surface_of_uterus"],
        visibleSystems: ["skeletal", "reproductive", "renal"],
        ghostOthers: true,
        summary: "The vascular endometrial lining prepares cyclically for implantation beneath the powerful smooth-muscle myometrium.",
        mechanismBullets: [
          "Anteversion positions the uterine body comfortably superior to the urinary bladder",
          "Estrogen drives endometrial proliferation; progesterone stabilizes secretory phase",
        ],
      },
      {
        id: "fem-cervix",
        stageLabel: "3. Cervix & Ligaments",
        title: "Cervical Barrier & Pelvic Ligament Support",
        organId: "cervix_of_uterus",
        femaleOrganId: "cervix_of_uterus",
        highlightOrganIds: ["cervix_of_uterus", "cardinal_ligament_l", "cardinal_ligament_r"],
        femaleHighlightOrganIds: ["cervix_of_uterus", "cardinal_ligament_l", "cardinal_ligament_r", "broad_ligament_of_uterus"],
        visibleSystems: ["skeletal", "reproductive"],
        ghostOthers: true,
        summary: "The fibrous cervix protects the sterile uterine cavity while cardinal and uterosacral ligaments anchor it within the female pelvis.",
        mechanismBullets: [
          "Cervical mucus permeability shifts cyclically under estrogen and progesterone",
          "Broad, round, cardinal, and uterosacral ligaments maintain uterine alignment",
        ],
      },
      {
        id: "fem-mammary",
        stageLabel: "4. Mammary Glands",
        title: "Lobular Milk Synthesis & Lactiferous Ducts",
        organId: "lobes_of_mammary_gland_l",
        femaleOrganId: "lobes_of_mammary_gland_l",
        highlightOrganIds: ["lobes_of_mammary_gland_l", "lobes_of_mammary_gland_r", "lactiferous_ducts_l", "lactiferous_ducts_r"],
        femaleHighlightOrganIds: ["lobes_of_mammary_gland_l", "lobes_of_mammary_gland_r", "lactiferous_ducts_l", "lactiferous_ducts_r"],
        visibleSystems: ["skeletal", "integumentary"],
        ghostOthers: true,
        summary: "15–20 mammary lobes synthesize milk under prolactin and eject it through lactiferous ducts under oxytocin.",
        mechanismBullets: [
          "Cooper's suspensory ligaments support mammary architecture against pectoral fascia",
          "Lactiferous sinuses beneath the areola converge at the nipple",
        ],
      },
    ],
  },
];
