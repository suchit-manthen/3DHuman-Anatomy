import type { MicroInsetSlug, RegionMeta, StudyTour, SystemMeta, SystemSlug } from "./types";

export const ANATOMY_SYSTEMS: SystemMeta[] = [
  {
    slug: "skeletal",
    name: "Skeletal System",
    shortName: "Skeletal",
    defaultLayerOrder: 10,
    accentHex: "#C5B495",
    description: "Axial and appendicular bones, cranium, teeth, vertebral column, and pelvis.",
    defaultVisibleMale: true,
    defaultVisibleFemale: true,
  },
  {
    slug: "articular",
    name: "Articular System (Joints & Ligaments)",
    shortName: "Joints & Ligaments",
    defaultLayerOrder: 18,
    accentHex: "#9EAAB5",
    description: "Joint capsules, articular cartilages, menisci, intervertebral discs, and ligaments.",
    defaultVisibleMale: false,
    defaultVisibleFemale: false,
  },
  {
    slug: "nervous",
    name: "Nervous System",
    shortName: "Nervous",
    defaultLayerOrder: 26,
    accentHex: "#D1A12F",
    description: "Brain, cerebellum, brainstem, spinal cord, cranial nerves, and peripheral trunks.",
    defaultVisibleMale: false,
    defaultVisibleFemale: false,
  },
  {
    slug: "cardiovascular",
    name: "Cardiovascular System",
    shortName: "Cardiovascular",
    defaultLayerOrder: 34,
    accentHex: "#BC363C",
    description: "Heart chambers, coronary vessels, systemic arteries, and venous return.",
    defaultVisibleMale: true,
    defaultVisibleFemale: true,
  },
  {
    slug: "endocrine",
    name: "Endocrine System",
    shortName: "Endocrine",
    defaultLayerOrder: 40,
    accentHex: "#875DA8",
    description: "Pituitary, thyroid, parathyroid, adrenal, and pineal glands.",
    defaultVisibleMale: false,
    defaultVisibleFemale: false,
  },
  {
    slug: "lymphatic",
    name: "Lymphatic System",
    shortName: "Lymphatic",
    defaultLayerOrder: 45,
    accentHex: "#4E8D5E",
    description: "Spleen, thymus, thoracic duct, and regional lymph node chains.",
    defaultVisibleMale: false,
    defaultVisibleFemale: true,
  },
  {
    slug: "renal",
    name: "Urinary (Renal) System",
    shortName: "Urinary",
    defaultLayerOrder: 50,
    accentHex: "#A66A38",
    description: "Kidneys, renal pelvis, ureters, urinary bladder, and urethra.",
    defaultVisibleMale: true,
    defaultVisibleFemale: true,
  },
  {
    slug: "reproductive",
    name: "Reproductive System",
    shortName: "Reproductive",
    defaultLayerOrder: 54,
    accentHex: "#B15D7B",
    description: "Sex-specific internal and external reproductive anatomy.",
    defaultVisibleMale: false,
    defaultVisibleFemale: true,
  },
  {
    slug: "digestive",
    name: "Digestive System",
    shortName: "Digestive",
    defaultLayerOrder: 60,
    accentHex: "#A66E51",
    description: "Liver, gallbladder, stomach, pancreas, small intestine, and colon.",
    defaultVisibleMale: true,
    defaultVisibleFemale: true,
  },
  {
    slug: "respiratory",
    name: "Respiratory System",
    shortName: "Respiratory",
    defaultLayerOrder: 66,
    accentHex: "#6D8DA6",
    description: "Larynx, trachea, bronchial tree, and pulmonary lobes.",
    defaultVisibleMale: true,
    defaultVisibleFemale: true,
  },
  {
    slug: "muscular",
    name: "Muscular System",
    shortName: "Muscular",
    defaultLayerOrder: 82,
    accentHex: "#9F3E44",
    description: "Superficial and deep skeletal muscles, tendons, aponeuroses, and bursae.",
    defaultVisibleMale: false,
    defaultVisibleFemale: false,
  },
  {
    slug: "regional",
    name: "Fascia & Regional Envelope",
    shortName: "Fascia & Regions",
    defaultLayerOrder: 94,
    accentHex: "#B69C89",
    description: "Superficial fascial envelopes, cutaneous zones, and surface landmarks.",
    defaultVisibleMale: false,
    defaultVisibleFemale: false,
  },
  {
    slug: "integumentary",
    name: "Integumentary & Breast",
    shortName: "Integumentary",
    defaultLayerOrder: 100,
    accentHex: "#CFA58E",
    description: "External skin envelope and mammary glandular anatomy (Female HRA).",
    defaultVisibleMale: false,
    defaultVisibleFemale: true,
  },
];

export const SYSTEM_MAP = Object.fromEntries(
  ANATOMY_SYSTEMS.map((s) => [s.slug, s])
) as Record<SystemSlug, SystemMeta>;

export function normalizeLegacySystem(slug: string): SystemSlug {
  if (slug === "circulatory") return "cardiovascular";
  if (slug === "urinary") return "renal";
  return (SYSTEM_MAP[slug as SystemSlug] ? slug : "skeletal") as SystemSlug;
}

export const BODY_REGIONS: RegionMeta[] = [
  {
    slug: "head-neck",
    name: "Head & Neck",
    cameraPosition: [0.16, 1.56, 0.62],
    cameraTarget: [0, 1.52, 0.02],
  },
  {
    slug: "thorax",
    name: "Thorax",
    cameraPosition: [0.24, 1.28, 0.85],
    cameraTarget: [0, 1.24, 0.02],
  },
  {
    slug: "abdomen",
    name: "Abdomen",
    cameraPosition: [0.22, 1.06, 0.82],
    cameraTarget: [0, 1.04, 0.02],
  },
  {
    slug: "pelvis",
    name: "Pelvis",
    cameraPosition: [0.22, 0.88, 0.78],
    cameraTarget: [0, 0.86, 0.01],
  },
  {
    slug: "upper-limb",
    name: "Upper Limb",
    cameraPosition: [-0.66, 1.16, 0.92],
    cameraTarget: [-0.24, 1.12, 0.0],
  },
  {
    slug: "lower-limb",
    name: "Lower Limb",
    cameraPosition: [0.38, 0.48, 1.38],
    cameraTarget: [0.02, 0.46, 0.0],
  },
  {
    slug: "back",
    name: "Back & Spine",
    cameraPosition: [0.35, 1.18, -1.35],
    cameraTarget: [0, 1.12, -0.02],
  },
];

export const MICRO_INSETS: Record<
  MicroInsetSlug,
  {
    title: string;
    scaleLabel: string;
    subtitle: string;
    note: string;
  }
> = {
  "skin-strata": {
    title: "Skin Strata Cross-Section",
    scaleLabel: "~2–4 mm depth",
    subtitle: "Epidermis, dermis, hypodermis, hair follicle, and glands",
    note: "Gross 3D human atlases model outer integument envelopes; microscopic epidermal strata and dermal appendages are shown here at accurate depth order.",
  },
  "capillary-bed": {
    title: "Capillary Bed Exchange",
    scaleLabel: "5–10 µm vessel diameter",
    subtitle: "Arteriole → Metarteriole / Capillary Network → Venule",
    note: "True capillaries are single-endothelial-cell vessels (~5–10 µm) far below whole-body mesh resolution. This schematic depicts O₂ offload and CO₂ uptake.",
  },
  nephron: {
    title: "Renal Nephron Unit",
    scaleLabel: "~1 million per kidney",
    subtitle: "Glomerulus, Bowman's capsule, PCT, Loop of Henle, DCT & collecting duct",
    note: "Functional filtration unit responsible for glomerular filtration, tubular reabsorption, and secretion.",
  },
  alveolus: {
    title: "Pulmonary Alveolus & Gas Exchange",
    scaleLabel: "~200–300 µm diameter",
    subtitle: "Type I/II pneumocytes, surfactant layer, and pulmonary capillary",
    note: "Site of passive O₂ diffusion into hemoglobin and CO₂ diffusion into alveolar air across the ~0.5 µm blood–air barrier.",
  },
  "lymph-node": {
    title: "Lymph Node Architecture",
    scaleLabel: "~5–15 mm bean-shaped organ",
    subtitle: "Afferent vessels, cortex follicles, paracortex, medulla & efferent vessel",
    note: "Filters lymph fluid and houses B-cell germinal centers and T-cell zones for adaptive immune surveillance.",
  },
};

export const STUDY_TOURS: StudyTour[] = [
  {
    id: "cardiopulmonary",
    title: "Cardiopulmonary System",
    subtitle: "Inspect the real sternum, pulmonary lobes, ascending aorta, and superior vena cava",
    sex: "male",
    difficulty: 1,
    steps: [
      {
        organId: "body_of_sternum",
        title: "1. Sternal Shield",
        caption: "The body and manubrium of the sternum guard the anterior mediastinum.",
        visibleSystems: ["skeletal", "cardiovascular", "respiratory"],
        camera: { pos: [0.24, 1.32, 0.78], target: [0, 1.28, 0.02] },
      },
      {
        organId: "ascending_aorta",
        title: "2. Ascending Aorta",
        caption: "Oxygenated systemic outflow ascending directly from the left ventricle.",
        visibleSystems: ["skeletal", "cardiovascular"],
        camera: { pos: [0.16, 1.31, 0.6], target: [0.01, 1.29, 0.01] },
      },
      {
        organId: "superior_vena_cava",
        title: "3. Superior Vena Cava",
        caption: "Returns deoxygenated venous blood from head, neck, and upper limbs to the right atrium.",
        visibleSystems: ["cardiovascular"],
        camera: { pos: [-0.14, 1.33, 0.56], target: [-0.02, 1.31, 0.01] },
      },
      {
        organId: "superior_lobe_of_right_lung",
        title: "4. Pulmonary Lobes",
        caption: "Right lung has three distinct lobes (superior, middle, inferior); left lung has two lobes.",
        visibleSystems: ["skeletal", "respiratory", "cardiovascular"],
        camera: { pos: [0.26, 1.31, 0.85], target: [0, 1.29, 0.0] },
      },
    ],
  },
  {
    id: "female-pelvis",
    title: "Female Trunk & Pelvic Anatomy (NIH HRA)",
    subtitle: "Explore Visible Human Female reproductive, renal, mammary, and L6 vertebral anatomy",
    sex: "female",
    difficulty: 2,
    steps: [
      {
        organId: "vertebra_l6",
        title: "1. Visible Human Female L6 Variant",
        caption: "Real CT-segmented Visible Human Female skeleton featuring an anatomical 6th lumbar vertebra (L6).",
        visibleSystems: ["skeletal"],
        camera: { pos: [0.24, 0.34, 0.95], target: [0, 0.28, -0.06] },
      },
      {
        organId: "body_of_uterus",
        title: "2. Uterus & Cervix",
        caption: "Positioned within the true pelvis posterior-superior to the urinary bladder.",
        visibleSystems: ["skeletal", "reproductive", "renal"],
        camera: { pos: [0.18, 0.14, 0.72], target: [0, 0.08, -0.04] },
      },
      {
        organId: "ovary_l",
        title: "3. Ovaries & Uterine Tubes",
        caption: "Paired reproductive and endocrine organs flanked by the fimbriated ampulla.",
        visibleSystems: ["reproductive", "skeletal"],
        camera: { pos: [0.16, 0.15, 0.65], target: [0.02, 0.1, -0.05] },
      },
      {
        organId: "body_of_breast_l",
        title: "4. Mammary & Integumentary Layer",
        caption: "Superficial anterior thoracic breast and suspensory ligaments.",
        visibleSystems: ["skeletal", "integumentary", "reproductive"],
        camera: { pos: [0.24, 0.44, 0.98], target: [0, 0.42, 0.0] },
      },
    ],
  },
  {
    id: "neuro-msk",
    title: "Lower Limb Skeletal & Sciatic Pathway",
    subtitle: "Follow the real hip bone, femur, and sciatic nerve from pelvis to knee",
    sex: "male",
    difficulty: 2,
    steps: [
      {
        organId: "hip_bone_r",
        title: "1. Pelvic Girdle (Hip Bone)",
        caption: "Fused ilium, ischium, and pubis forming the acetabulum and greater sciatic notch.",
        visibleSystems: ["skeletal"],
        camera: { pos: [-0.28, 0.92, 0.85], target: [-0.05, 0.88, 0] },
      },
      {
        organId: "femur_r",
        title: "2. Right Femur",
        caption: "Longest weight-bearing bone with femoral head, neck, greater/lesser trochanters, and condyles.",
        visibleSystems: ["skeletal", "articular"],
        camera: { pos: [-0.25, 0.68, 1.15], target: [-0.08, 0.66, 0] },
      },
      {
        organId: "sciatic_nerve_r",
        title: "3. Right Sciatic Nerve (L4–S3)",
        caption: "Thickest peripheral nerve trunk descending posteriorly from pelvis to popliteal fossa.",
        visibleSystems: ["skeletal", "nervous"],
        camera: { pos: [-0.28, 0.68, -1.05], target: [-0.08, 0.64, -0.02] },
      },
    ],
  },
];
