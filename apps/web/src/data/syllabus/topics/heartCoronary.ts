import type { StudyTopic } from "../types";

const CHAMBERS = [
  "right_atrium",
  "right_ventricle",
  "left_atrium",
  "left_ventricle",
] as const;

const GREAT_VESSELS = [
  "ascending_aorta",
  "aortic_arch",
  "pulmonary_trunk",
  "bifurcation_of_pulmonary_trunk",
  "right_pulmonary_artery",
  "left_pulmonary_artery",
  "superior_vena_cava",
  "inferior_vena_cava_thoracic_part",
  "right_superior_pulmonary_vein",
  "right_inferior_pulmonary_vein",
  "left_superior_pulmonary_vein",
  "left_inferior_pulmonary_vein",
] as const;

const CORONARY_ARTERIES = [
  "left_coronary_artery",
  "anterior_interventricular_artery",
  "septal_branches_of_anterior_interventricular_artery",
  "circumflex_artery_of_heart",
  "right_coronary_artery",
  "right_inferolateral_branch_of_right_coronary_artery",
] as const;

const CARDIAC_VEINS = [
  "coronary_sinus",
  "great_cardiac_vein",
  "middle_cardiac_vein",
  "inferior_vein_of_left_ventricle",
] as const;

const AORTIC_VALVE = [
  "right_coronary_leaflet",
  "left_coronary_leaflet",
  "non_coronary_leaflet",
] as const;

const PULMONARY_VALVE = [
  "anterior_semilunar_leaflet_of_pulmonary_valve",
  "right_semilunar_leaflet_of_pulmonary_valve",
  "left_semilunar_leaflet_of_pulmonary_valve",
] as const;

const AV_VALVES = [
  "inferior_leaflet_of_right_atrioventricular_valve",
  "septal_leaflet_of_right_atrioventricular_valve",
  "posterior_leaflet_of_left_atrioventricular_valve",
] as const;

const PAPILLARY_MUSCLES = [
  "anterior_papillary_muscle_of_right_ventricle",
  "inferior_papillary_muscle_of_right_ventricle",
  "septal_papillary_muscle_of_right_ventricle",
  "inferior_papillary_muscle_of_left_ventricle",
] as const;

const HEART_SHELL_CONTEXT = [
  ...CHAMBERS,
  "ascending_aorta",
  "pulmonary_trunk",
  "superior_vena_cava",
];

const HD_HEART_MODEL_URL = "/models/lessons/heart_hra_detail.glb";

const HD_CHAMBERS = [
  "vh_m_right_cardiac_atrium",
  "vh_m_heart_right_ventricle",
  "vh_m_left_cardiac_atrium",
  "vh_m_heart_left_ventricle",
];

export const HEART_CORONARY_TOPIC: StudyTopic = {
  id: "heart-coronary",
  region: "thorax",
  regionLabel: "Thorax",
  paper: "I",
  cbmeCodes: ["AN22.1", "AN22.2", "AN22.3", "AN22.4", "AN22.5"],
  title: "Heart & Coronary Circulation",
  subtitle: "Chambers, valves, coronary arteries, cardiac veins, and myocardial infarction territories",
  estimatedMinutes: 18,
  reviewStatus: "draft",
  systems: ["cardiovascular"],
  xraySystems: ["cardiovascular", "skeletal"],
  contextOrganIds: HEART_SHELL_CONTEXT,
  relatedOrganIds: [
    ...CHAMBERS,
    ...GREAT_VESSELS,
    ...CORONARY_ARTERIES,
    ...CARDIAC_VEINS,
    ...AORTIC_VALVE,
    ...PULMONARY_VALVE,
    ...AV_VALVES,
    ...PAPILLARY_MUSCLES,
  ],
  defaultStepId: "chambers-vessels",
  diagram: "heart-coronary",
  atAGlance: [
    { label: "Location", value: "Middle mediastinum (T5–T8)" },
    { label: "Apex Beat", value: "Left 5th ICS, 9 cm from midline" },
    { label: "Dominance", value: "Right coronary (~85%)" },
    { label: "Nerve Supply", value: "Cardiac plexus (Vagus + T1–T5)" },
  ],
  steps: [
    {
      id: "chambers-vessels",
      title: "Chambers & Great Vessels",
      shortLabel: "Chambers",
      kind: "anatomy",
      cutawayOrganIds: ["right_ventricle", "left_ventricle", "right_atrium", "left_atrium"],
      roles: {
        right_atrium: "vein",
        right_ventricle: "vein",
        superior_vena_cava: "vein",
        inferior_vena_cava_thoracic_part: "vein",
        pulmonary_trunk: "vein",
        bifurcation_of_pulmonary_trunk: "vein",
        right_pulmonary_artery: "vein",
        left_pulmonary_artery: "vein",
        left_atrium: "artery",
        left_ventricle: "artery",
        ascending_aorta: "artery",
        aortic_arch: "artery",
        right_superior_pulmonary_vein: "artery",
        right_inferior_pulmonary_vein: "artery",
        left_superior_pulmonary_vein: "artery",
        left_inferior_pulmonary_vein: "artery",
      },
      focusOrganIds: [
        "right_atrium",
        "right_ventricle",
        "left_atrium",
        "left_ventricle",
        "ascending_aorta",
        "pulmonary_trunk",
        "superior_vena_cava",
      ],
      pins: [
        { organId: "superior_vena_cava", label: "SVC", role: "vein" },
        { organId: "right_atrium", label: "Right Atrium", role: "vein" },
        { organId: "right_ventricle", label: "Right Ventricle", role: "vein" },
        { organId: "aortic_arch", label: "Aortic Arch", role: "artery" },
        { organId: "pulmonary_trunk", label: "Pulmonary Trunk", role: "vein" },
        { organId: "left_ventricle", label: "Left Ventricle", role: "artery" },
      ],
      legend: [
        { role: "vein", label: "Right Heart & Deoxygenated Flow" },
        { role: "artery", label: "Left Heart & Oxygenated Flow" },
      ],
      cameraDir: [0.22, 0.08, 0.97],
      cameraPadding: 2.35,
      minCameraDist: 0.42,
      summary:
        "The sternocostal (anterior) surface is formed mainly by the right ventricle (2/3) and right atrium. The left ventricle forms the apex and left border, while the left atrium forms most of the posterior base.",
      keyPoint:
        "Blue structures carry deoxygenated blood through the right heart to the lungs; crimson structures return oxygenated blood via pulmonary veins to the left heart and systemic aorta.",
      clinicalTakeaway:
        "Right ventricular enlargement lifts the parasternal border; left atrial enlargement compresses the esophagus posteriorly (dysphagia) and left recurrent laryngeal nerve (Ortner syndrome).",
    },
    {
      id: "coronary-arteries",
      title: "Coronary Arterial Tree (LCA vs RCA)",
      shortLabel: "Coronaries",
      kind: "anatomy",
      roles: {
        right_atrium: "context",
        right_ventricle: "context",
        left_atrium: "context",
        left_ventricle: "context",
        ascending_aorta: "context",
        pulmonary_trunk: "context",
        left_coronary_artery: "artery",
        anterior_interventricular_artery: "artery",
        septal_branches_of_anterior_interventricular_artery: "artery",
        circumflex_artery_of_heart: "artery",
        right_coronary_artery: "nerve",
        right_inferolateral_branch_of_right_coronary_artery: "nerve",
      },
      focusOrganIds: [
        "left_coronary_artery",
        "anterior_interventricular_artery",
        "circumflex_artery_of_heart",
        "right_coronary_artery",
        "right_ventricle",
        "left_ventricle",
      ],
      pins: [
        { organId: "left_coronary_artery", label: "Left Coronary (LCA)", role: "artery" },
        { organId: "anterior_interventricular_artery", label: "LAD (Anterior IV)", role: "artery" },
        { organId: "circumflex_artery_of_heart", label: "Circumflex (LCx)", role: "artery" },
        { organId: "right_coronary_artery", label: "Right Coronary (RCA)", role: "nerve" },
        { organId: "septal_branches_of_anterior_interventricular_artery", label: "Septal Perforators", role: "artery" },
      ],
      legend: [
        { role: "artery", label: "Left Coronary System (LCA / LAD / LCx)" },
        { role: "nerve", label: "Right Coronary System (RCA)" },
        { role: "context", label: "Translucent Chambers" },
      ],
      cameraDir: [0.34, 0.14, 0.93],
      cameraPadding: 2.25,
      minCameraDist: 0.36,
      summary:
        "Both coronary arteries arise from the aortic sinuses immediately above the aortic valve and fill primarily during ventricular diastole. Chambers are rendered as translucent glass so you can trace every branch cleanly.",
      keyPoint:
        "Left Coronary Artery (crimson) bifurcates into LAD (anterior interventricular groove + anterior 2/3 of IV septum) and LCx (left AV groove). Right Coronary Artery (amber) runs in the right AV groove and supplies the SA/AV nodes in most people.",
      clinicalTakeaway:
        "Coronary dominance is defined by which artery gives off the posterior interventricular artery (PDA): RCA in ~85% (right-dominant), LCx in ~8–10% (left-dominant), or both (codominant).",
    },
    {
      id: "cardiac-veins",
      title: "Cardiac Veins & Coronary Sinus (Posterior)",
      shortLabel: "Cardiac Veins",
      kind: "anatomy",
      roles: {
        right_atrium: "context",
        right_ventricle: "context",
        left_atrium: "context",
        left_ventricle: "context",
        ascending_aorta: "context",
        coronary_sinus: "primary",
        great_cardiac_vein: "vein",
        middle_cardiac_vein: "vein",
        inferior_vein_of_left_ventricle: "vein",
      },
      focusOrganIds: [
        "coronary_sinus",
        "great_cardiac_vein",
        "middle_cardiac_vein",
        "inferior_vein_of_left_ventricle",
        "left_ventricle",
      ],
      pins: [
        { organId: "coronary_sinus", label: "Coronary Sinus", role: "primary" },
        { organId: "great_cardiac_vein", label: "Great Cardiac Vein", role: "vein" },
        { organId: "middle_cardiac_vein", label: "Middle Cardiac Vein", role: "vein" },
        { organId: "inferior_vein_of_left_ventricle", label: "Inferior Vein of LV", role: "vein" },
      ],
      legend: [
        { role: "primary", label: "Coronary Sinus (Posterior AV Groove)" },
        { role: "vein", label: "Tributary Cardiac Veins" },
        { role: "context", label: "Translucent Chambers" },
      ],
      cameraDir: [-0.26, -0.28, -0.92],
      cameraPadding: 2.3,
      minCameraDist: 0.36,
      summary:
        "Most venous blood of the myocardium drains into the coronary sinus (teal), a 3 cm wide venous channel in the posterior coronary sulcus that opens into the posterior wall of the right atrium guarded by the Thebesian valve.",
      keyPoint:
        "Great cardiac vein accompanies LAD -> LCx; middle cardiac vein runs in the posterior interventricular groove; anterior cardiac veins bypass the sinus and drain directly into the right atrium.",
      clinicalTakeaway:
        "Electrophysiologists cannulate the coronary sinus via the right atrium to place left ventricular pacing leads for cardiac resynchronization therapy (CRT).",
    },
    {
      id: "valves-papillary",
      title: "Complete 4 Valves, Septum & Chordae (HD Model)",
      shortLabel: "Valves & Chordae",
      kind: "anatomy",
      standaloneModelUrl: HD_HEART_MODEL_URL,
      overlayKind: "chordae",
      cutawayOrganIds: HD_CHAMBERS,
      defaultCutaway: 0.44,
      roles: {
        vh_m_right_cardiac_atrium: "context",
        vh_m_heart_right_ventricle: "context",
        vh_m_left_cardiac_atrium: "context",
        vh_m_heart_left_ventricle: "context",
        vh_m_interventricular_septum: "septum",
        vh_m_aortic_valve: "artery",
        vh_m_pulmonary_valve: "vein",
        vh_m_mitral_valve: "valve",
        vh_m_tricuspid_valve: "valve",
        vh_m_papillary_muscle_of_heart_anterior: "nerve",
        vh_m_papillary_muscle_of_heart_posterior: "nerve",
        vh_m_papillary_muscle_of_heart_medial: "nerve",
        vh_m_papillary_muscle_of_heart_anterolateral: "nerve",
        vh_m_papillary_muscle_of_heart_posteromedial: "nerve",
      },
      focusOrganIds: [
        "vh_m_mitral_valve",
        "vh_m_tricuspid_valve",
        "vh_m_aortic_valve",
        "vh_m_pulmonary_valve",
        "vh_m_interventricular_septum",
        "vh_m_papillary_muscle_of_heart_anterior",
        "vh_m_papillary_muscle_of_heart_anterolateral",
        "vh_m_papillary_muscle_of_heart_posteromedial",
      ],
      pins: [
        { organId: "vh_m_pulmonary_valve", label: "Pulmonary Valve", role: "vein" },
        { organId: "vh_m_aortic_valve", label: "Aortic Valve", role: "artery" },
        { organId: "vh_m_mitral_valve", label: "Mitral Valve (Full)", role: "valve" },
        { organId: "vh_m_tricuspid_valve", label: "Tricuspid Valve (Full)", role: "valve" },
        { organId: "vh_m_interventricular_septum", label: "IV Septum", role: "septum" },
        { organId: "vh_m_papillary_muscle_of_heart_posteromedial", label: "Posteromedial Papillary", role: "nerve" },
      ],
      legend: [
        { role: "artery", label: "Aortic Valve & Fibrous Ring" },
        { role: "vein", label: "Pulmonary Valve" },
        { role: "valve", label: "Complete Mitral & Tricuspid Valves" },
        { role: "nerve", label: "All 5 Papillary Muscles + 3D Chordae" },
        { role: "septum", label: "Translucent IV Septum" },
      ],
      cameraDir: [-0.20, 0.44, 0.87],
      cameraPadding: 1.9,
      minCameraDist: 0.24,
      summary:
        "Powered by the standalone 164,000-triangle NIH HRA Visible Human Male Heart with an open anterior ventricular cutaway: inspect all 4 sculpted valves, fibrous skeleton rings, translucent interventricular septum, all 5 papillary muscles, and branching 3D chordae tendineae.",
      keyPoint:
        "S1 = closure of AV valves (mitral & tricuspid) at onset of systole. S2 = closure of semilunar valves (aortic & pulmonary) at onset of diastole. Chordae tendineae tether the leaflet margins to the papillary muscles.",
      clinicalTakeaway:
        "The posteromedial papillary muscle of the LV has a single blood supply (PDA), making it far more vulnerable to rupture after an inferior wall MI than the dual-supplied anterolateral papillary muscle.",
    },
    {
      id: "conduction-system",
      title: "3D Cardiac Conduction System (HD Model)",
      shortLabel: "Conduction 3D",
      kind: "anatomy",
      standaloneModelUrl: HD_HEART_MODEL_URL,
      overlayKind: "conduction",
      cutawayOrganIds: HD_CHAMBERS,
      defaultCutaway: 0.36,
      roles: {
        vh_m_right_cardiac_atrium: "context",
        vh_m_heart_right_ventricle: "context",
        vh_m_left_cardiac_atrium: "context",
        vh_m_heart_left_ventricle: "context",
        vh_m_interventricular_septum: "septum",
        vh_m_tricuspid_valve: "context",
        vh_m_mitral_valve: "context",
        vh_m_papillary_muscle_of_heart_anterior: "context",
      },
      focusOrganIds: [
        "vh_m_right_cardiac_atrium",
        "vh_m_interventricular_septum",
        "vh_m_heart_right_ventricle",
        "vh_m_heart_left_ventricle",
      ],
      pins: [
        { organId: "vh_m_right_cardiac_atrium", label: "SA Node", role: "nerve", anchorKey: "conduction_sa_node" },
        { organId: "vh_m_left_cardiac_atrium", label: "Bachmann's Bundle", role: "nerve", anchorKey: "conduction_bachmann" },
        { organId: "vh_m_tricuspid_valve", label: "AV Node (Triangle of Koch)", role: "primary", anchorKey: "conduction_av_node" },
        { organId: "vh_m_interventricular_septum", label: "Bundle of His", role: "primary", anchorKey: "conduction_his" },
        { organId: "vh_m_heart_right_ventricle", label: "Right Bundle Branch", role: "nerve", anchorKey: "conduction_rbb" },
        { organId: "vh_m_heart_left_ventricle", label: "Left Fascicles & Purkinje", role: "nerve", anchorKey: "conduction_lbb" },
      ],
      legend: [
        { role: "nerve", label: "SA Node, Internodals, Bachmann's, RBB/LBB & Purkinje" },
        { role: "primary", label: "AV Node & Penetrating Bundle of His" },
        { role: "septum", label: "Translucent Interventricular Septum" },
      ],
      cameraDir: [0.06, 0.14, 0.99],
      cameraPadding: 1.92,
      minCameraDist: 0.25,
      summary:
        "Watch the synchronized 3D depolarization cycle: SA Node fires across 3 Internodal Tracts + Bachmann's Bundle, pauses physiologically at the AV Node (Triangle of Koch), sprints down the Bundle of His through the translucent septum, and splits down Right & Left Bundle Branches into subendocardial Purkinje arborizations.",
      keyPoint:
        "AV nodal delay (~0.1 s) allows atrial systole to complete ventricular filling before rapid Purkinje depolarization contracts the ventricles from apex toward base.",
      clinicalTakeaway:
        "RCA supplies the SA node (~60%) and AV node (~80%); LAD septal perforators supply the Right Bundle Branch and Left Anterior Fascicle—explaining why anterior MI causes bundle branch block while inferior MI causes AV block.",
    },
    {
      id: "lad-occlusion",
      title: "LAD Occlusion — Anterior Wall MI",
      shortLabel: "LAD Occlusion",
      kind: "clinical",
      overlayKind: "occlusion-lad",
      roles: {
        right_atrium: "context",
        right_ventricle: "context",
        left_atrium: "context",
        ascending_aorta: "context",
        right_coronary_artery: "context",
        circumflex_artery_of_heart: "context",
        left_coronary_artery: "artery",
        anterior_interventricular_artery: "lesion",
        septal_branches_of_anterior_interventricular_artery: "lesion",
        left_ventricle: "territory",
      },
      focusOrganIds: [
        "anterior_interventricular_artery",
        "septal_branches_of_anterior_interventricular_artery",
        "left_ventricle",
      ],
      pins: [
        { organId: "anterior_interventricular_artery", label: "Occluded LAD", role: "lesion" },
        { organId: "septal_branches_of_anterior_interventricular_artery", label: "Ischemic Septal Branches", role: "lesion" },
        { organId: "left_ventricle", label: "Anterior LV Territory", role: "territory" },
      ],
      legend: [
        { role: "lesion", label: "Occluded Vessel (LAD + Septal Branches)" },
        { role: "territory", label: "Ischemic Territory (Anterior LV & Septum)" },
        { role: "context", label: "Unaffected Context" },
      ],
      cameraDir: [0.42, 0.12, 0.90],
      cameraPadding: 2.3,
      minCameraDist: 0.36,
      summary:
        "Proximal occlusion of the Left Anterior Descending (anterior interventricular) artery is the most common and lethal coronary occlusion ('widow-maker'), depriving the anterior LV wall, apex, and anterior two-thirds of the interventricular septum.",
      keyPoint:
        "ECG hallmark: ST-segment elevation in precordial leads V1–V4. Septal perforator ischemia can trigger right or left bundle branch block and ventricular septal rupture.",
      clinicalTakeaway:
        "Left internal thoracic (mammary) artery (LITA/LIMA) is the gold-standard bypass conduit anastomosed to the LAD during CABG due to >90% 10-year patency.",
    },
    {
      id: "rca-occlusion",
      title: "RCA Occlusion — Inferior MI & Nodal Block",
      shortLabel: "RCA Occlusion",
      kind: "clinical",
      overlayKind: "occlusion-rca",
      roles: {
        left_atrium: "context",
        left_ventricle: "context",
        ascending_aorta: "context",
        anterior_interventricular_artery: "context",
        circumflex_artery_of_heart: "context",
        right_coronary_artery: "lesion",
        right_inferolateral_branch_of_right_coronary_artery: "lesion",
        right_atrium: "territory",
        right_ventricle: "territory",
      },
      focusOrganIds: [
        "right_coronary_artery",
        "right_inferolateral_branch_of_right_coronary_artery",
        "right_ventricle",
        "right_atrium",
      ],
      pins: [
        { organId: "right_coronary_artery", label: "Occluded RCA", role: "lesion" },
        { organId: "right_atrium", label: "SA Node / Right Atrium", role: "territory" },
        { organId: "right_ventricle", label: "Right Ventricular Wall", role: "territory" },
      ],
      legend: [
        { role: "lesion", label: "Occluded Right Coronary Artery" },
        { role: "territory", label: "Right Heart & Nodal Territory" },
        { role: "context", label: "Unaffected Context" },
      ],
      cameraDir: [-0.46, 0.08, 0.88],
      cameraPadding: 2.35,
      minCameraDist: 0.36,
      summary:
        "Proximal RCA occlusion impairs the right ventricle, inferior diaphragmatic wall (in right-dominant hearts), and frequently the SA node (~60%) and AV node (~80%).",
      keyPoint:
        "ECG hallmark: ST-segment elevation in inferior leads II, III, and aVF, frequently accompanied by sinus bradycardia or Mobitz I / complete AV block.",
      clinicalTakeaway:
        "Avoid nitrates in right ventricular infarction—RV stroke volume is preload-dependent and sudden venodilation can precipitate severe hypotension.",
    },
    {
      id: "lcx-occlusion",
      title: "LCx Occlusion — Lateral Wall MI",
      shortLabel: "LCx Occlusion",
      kind: "clinical",
      overlayKind: "occlusion-lcx",
      roles: {
        right_atrium: "context",
        right_ventricle: "context",
        ascending_aorta: "context",
        right_coronary_artery: "context",
        anterior_interventricular_artery: "context",
        left_coronary_artery: "artery",
        circumflex_artery_of_heart: "lesion",
        left_ventricle: "territory",
        left_atrium: "territory",
      },
      focusOrganIds: [
        "circumflex_artery_of_heart",
        "left_ventricle",
        "left_atrium",
      ],
      pins: [
        { organId: "circumflex_artery_of_heart", label: "Occluded LCx", role: "lesion" },
        { organId: "left_ventricle", label: "Lateral LV Wall", role: "territory" },
        { organId: "left_atrium", label: "Left Atrium", role: "territory" },
      ],
      legend: [
        { role: "lesion", label: "Occluded Circumflex Artery (LCx)" },
        { role: "territory", label: "Lateral Left Heart Territory" },
        { role: "context", label: "Unaffected Context" },
      ],
      cameraDir: [0.84, 0.12, 0.53],
      cameraPadding: 2.35,
      minCameraDist: 0.36,
      summary:
        "The left circumflex artery curves posteriorly in the left atrioventricular groove under the left auricle, supplying the lateral and posterior walls of the left ventricle via obtuse marginal branches.",
      keyPoint:
        "ECG hallmark: ST-segment elevation in lateral leads I, aVL, V5, and V6 (and posterior reciprocal ST depression in V1–V3 in left-dominant hearts).",
      clinicalTakeaway:
        "In left-dominant hearts (~8–10%), LCx also gives rise to the posterior interventricular artery (PDA) and AV nodal branch.",
    },
  ],
  notes: [
    {
      id: "external-features",
      heading: "1. External Surfaces, Borders & Apex (AN22.1)",
      defaultOpen: true,
      bullets: [
        "Apex: Formed exclusively by the left ventricle; lies in the left 5th intercostal space, ~9 cm from the midsternal line (just medial to the midclavicular line).",
        "Base (Posterior Surface): Formed predominantly by the left atrium (receiving 4 pulmonary veins) and a small strip of right atrium.",
        "Sternocostal (Anterior) Surface: Mainly right ventricle (2/3) and right atrium (1/3), separated by the anterior coronary sulcus.",
        "Diaphragmatic (Inferior) Surface: Left ventricle (left 2/3) and right ventricle (right 1/3), resting on the central tendon of the diaphragm.",
      ],
      organRefs: [
        { organId: "left_ventricle", label: "Left Ventricle", stepId: "chambers-vessels" },
        { organId: "right_ventricle", label: "Right Ventricle", stepId: "chambers-vessels" },
        { organId: "left_atrium", label: "Left Atrium", stepId: "chambers-vessels" },
      ],
    },
    {
      id: "chambers-valves",
      heading: "2. Chambers, Valves & Fibrous Skeleton (AN22.2)",
      bullets: [
        "Right Atrium: Smooth posterior sinus venarum (receives SVC, IVC, coronary sinus) separated from rough anterior musculi pectinati by crista terminalis; fossa ovalis lies on the interatrial septum.",
        "Right Ventricle: Trabeculae carneae, 3 papillary muscles (anterior, posterior/inferior, septal), and septomarginal trabecula (moderator band carrying the right bundle branch).",
        "Left Ventricle: Myocardium is ~3× thicker than RV (8–12 mm vs 3–5 mm); conical smooth aortic vestibule; 2 large papillary muscles anchoring the bicuspid (mitral) valve.",
        "Auscultation Areas (not anatomical valve positions): Aortic = right 2nd ICS; Pulmonary = left 2nd ICS; Tricuspid = left lower sternal border (4th–5th ICS); Mitral = left 5th ICS midclavicular line.",
      ],
      organRefs: [
        { organId: "right_coronary_leaflet", label: "Aortic Cusps", stepId: "valves-papillary" },
        { organId: "posterior_leaflet_of_left_atrioventricular_valve", label: "Mitral Leaflet", stepId: "valves-papillary" },
        { organId: "anterior_papillary_muscle_of_right_ventricle", label: "Papillary Muscles", stepId: "valves-papillary" },
      ],
    },
    {
      id: "coronary-supply",
      heading: "3. Coronary Arteries & Dominance (AN22.3)",
      bullets: [
        "Left Coronary Artery (LCA): Arises from the left posterior aortic sinus, passes between pulmonary trunk and left auricle, and divides into Anterior Interventricular (LAD) and Circumflex (LCx) arteries.",
        "LAD Territory: Anterior 2/3 of interventricular septum (via septal perforators), anterior wall of LV, apex, and anterolateral papillary muscle (dual supply with LCx).",
        "Right Coronary Artery (RCA): Arises from the anterior aortic sinus, descends in right AV groove giving SA nodal branch (~60%), right marginal branch, AV nodal branch (~80%), and Posterior Interventricular Artery (PDA, ~85%).",
        "Functional End Arteries: Although microscopic anastomoses exist, sudden occlusion cannot be compensated acutely—causing transmural myocardial infarction.",
      ],
      organRefs: [
        { organId: "left_coronary_artery", label: "LCA", stepId: "coronary-arteries" },
        { organId: "anterior_interventricular_artery", label: "LAD", stepId: "coronary-arteries" },
        { organId: "circumflex_artery_of_heart", label: "LCx", stepId: "coronary-arteries" },
        { organId: "right_coronary_artery", label: "RCA", stepId: "coronary-arteries" },
      ],
    },
    {
      id: "venous-conduction",
      heading: "4. Venous Drainage & Conduction System (AN22.4)",
      bullets: [
        "Coronary Sinus: ~3 cm venous channel in the posterior coronary sulcus draining ~60–75% of myocardial venous blood into the right atrium (guarded by the valve of Thebesius).",
        "Main Tributaries: Great cardiac vein (accompanies LAD & LCx), Middle cardiac vein (accompanies PDA), Small cardiac vein (accompanies right marginal artery), Posterior/inferior vein of LV, Oblique vein of Marshall.",
        "Direct Drainage: Anterior cardiac veins (3–4 small veins crossing right AV groove directly into RA) and Venae cordis minimae (Thebesian veins opening directly into all 4 chambers).",
        "Conduction Impulse Path: SA node (upper end of crista terminalis) -> AV node (triangle of Koch) -> AV bundle of His -> Right & Left bundle branches -> Subendocardial Purkinje plexus.",
      ],
      organRefs: [
        { organId: "coronary_sinus", label: "Coronary Sinus", stepId: "cardiac-veins" },
        { organId: "great_cardiac_vein", label: "Great Cardiac Vein", stepId: "cardiac-veins" },
        { organId: "middle_cardiac_vein", label: "Middle Cardiac Vein", stepId: "cardiac-veins" },
      ],
    },
  ],
  viva: [
    {
      question: "Why do coronary arteries fill mainly during diastole instead of systole?",
      answer:
        "During ventricular systole, myocardial contraction compresses intramural coronary branches and the open aortic valve cusps partially shield the coronary ostia. During diastole, myocardium relaxes and elastic recoil of the aorta drives blood into the aortic sinuses and coronary ostia.",
    },
    {
      question: "Which papillary muscle ruptures most commonly after myocardial infarction, and why?",
      answer:
        "The posteromedial papillary muscle of the left ventricle—it receives a single blood supply from the posterior descending artery (PDA), whereas the anterolateral papillary muscle has a dual supply from both LAD and LCx.",
    },
    {
      question: "What are the boundaries of the Triangle of Koch, and what lies inside it?",
      answer:
        "Bounded by the Tendon of Todaro, septal leaflet of the tricuspid valve, and the orifice of the coronary sinus. It contains the Atrioventricular (AV) node.",
    },
  ],
  spotters: [
    {
      id: "sp-lad",
      organId: "anterior_interventricular_artery",
      role: "artery",
      contextOrganIds: HEART_SHELL_CONTEXT,
      cameraDir: [0.38, 0.14, 0.91],
      answer: "Anterior interventricular artery (LAD)",
      options: [
        "Anterior interventricular artery (LAD)",
        "Right coronary artery (RCA)",
        "Circumflex artery of heart (LCx)",
        "Great cardiac vein",
      ],
      hint: "Descends in the anterior interventricular groove toward the apex and supplies the anterior 2/3 of the septum.",
      explanation:
        "The anterior interventricular artery (LAD) is the continuation of the left coronary artery and is the most commonly occluded vessel in myocardial infarction.",
    },
    {
      id: "sp-sinus",
      organId: "coronary_sinus",
      role: "primary",
      contextOrganIds: HEART_SHELL_CONTEXT,
      cameraDir: [-0.24, -0.30, -0.92],
      answer: "Coronary sinus",
      options: [
        "Coronary sinus",
        "Great cardiac vein",
        "Inferior vena cava",
        "Middle cardiac vein",
      ],
      hint: "Wide venous channel lying in the posterior coronary (atrioventricular) sulcus before opening into the right atrium.",
      explanation:
        "The coronary sinus receives the great, middle, small, and oblique cardiac veins and empties into the posterior wall of the right atrium.",
    },
    {
      id: "sp-rca",
      organId: "right_coronary_artery",
      role: "nerve",
      contextOrganIds: HEART_SHELL_CONTEXT,
      cameraDir: [-0.45, 0.10, 0.89],
      answer: "Right coronary artery (RCA)",
      options: [
        "Right coronary artery (RCA)",
        "Left coronary artery (LCA)",
        "Circumflex artery of heart (LCx)",
        "Right pulmonary artery",
      ],
      hint: "Arises from the anterior aortic sinus and runs down the right atrioventricular sulcus.",
      explanation:
        "The RCA supplies the right atrium, right ventricle, SA node (~60%), AV node (~80%), and posterior 1/3 of the interventricular septum in right-dominant hearts.",
    },
    {
      id: "sp-aortic-cusp",
      organId: "right_coronary_leaflet",
      role: "valve",
      contextOrganIds: HEART_SHELL_CONTEXT,
      cameraDir: [0.28, 0.36, 0.89],
      answer: "Aortic valve (Right coronary semilunar cusp)",
      options: [
        "Aortic valve (Right coronary semilunar cusp)",
        "Pulmonary valve (Anterior semilunar cusp)",
        "Mitral valve (Posterior leaflet)",
        "Tricuspid valve (Septal leaflet)",
      ],
      hint: "Semilunar leaflet positioned at the root of the ascending aorta directly beneath the RCA ostium.",
      explanation:
        "The right coronary artery originates from the anterior (right coronary) aortic sinus immediately above this semilunar cusp.",
    },
    {
      id: "sp-gcv",
      organId: "great_cardiac_vein",
      role: "vein",
      contextOrganIds: HEART_SHELL_CONTEXT,
      cameraDir: [0.68, 0.14, 0.72],
      answer: "Great cardiac vein",
      options: [
        "Great cardiac vein",
        "Middle cardiac vein",
        "Coronary sinus",
        "Left superior pulmonary vein",
      ],
      hint: "Ascends alongside the LAD in the anterior interventricular groove, then curves left with the LCx to form the coronary sinus.",
      explanation:
        "The great cardiac vein is the largest tributary of the coronary sinus, draining the anterior LV wall and interventricular septum.",
    },
  ],
  clinicalCase: {
    title: "Crushing Substernal Chest Pain & Precordial ST Elevation",
    stem: "A 56-year-old man presents with 2 hours of severe retrosternal chest pain radiating to his left arm, diaphoresis, and a new right bundle branch block. ECG demonstrates 4 mm ST-segment elevation in leads V1–V4.",
    question: "Which coronary artery is most likely occluded, and which internal cardiac partition is at risk of septal rupture?",
    answer: "Proximal Anterior Interventricular Artery (LAD) — Anterior two-thirds of the interventricular septum",
    explanation:
      "Leads V1–V4 reflect the anteroseptal wall of the left ventricle. The LAD gives off anterior septal perforating arteries supplying the anterior 2/3 of the interventricular septum and the right/left bundle branches.",
    relatedStepId: "lad-occlusion",
  },
  mcqs: [
    {
      id: "hc-q1",
      cbmeCode: "AN22.1",
      prompt: "Which cardiac chamber forms the majority of the sternocostal (anterior) surface of the heart?",
      options: [
        { id: "a", text: "Left ventricle" },
        { id: "b", text: "Right ventricle" },
        { id: "c", text: "Left atrium" },
        { id: "d", text: "Right atrium" },
      ],
      correctId: "b",
      explanation:
        "The right ventricle forms approximately two-thirds of the sternocostal surface, making it the chamber most frequently injured in anterior penetrating chest trauma.",
      reference: "BD Chaurasia Human Anatomy Vol. 1 · Gray's Anatomy",
    },
    {
      id: "hc-q2",
      cbmeCode: "AN22.3",
      prompt: "Coronary arterial dominance is anatomically determined by the artery that gives origin to the:",
      options: [
        { id: "a", text: "Sinoatrial (SA) nodal artery" },
        { id: "b", text: "Anterior interventricular artery (LAD)" },
        { id: "c", text: "Posterior interventricular artery (PDA)" },
        { id: "d", text: "Right marginal artery" },
      ],
      correctId: "c",
      explanation:
        "Dominance is defined by the origin of the posterior interventricular (descending) artery: from the RCA in ~85% of hearts (right-dominant).",
      reference: "Moore's Clinically Oriented Anatomy · Ch. Thorax",
    },
    {
      id: "hc-q3",
      cbmeCode: "AN22.4",
      prompt: "Which cardiac veins bypass the coronary sinus and drain directly into the right atrium?",
      options: [
        { id: "a", text: "Great cardiac vein" },
        { id: "b", text: "Middle cardiac vein" },
        { id: "c", text: "Anterior cardiac veins" },
        { id: "d", text: "Oblique vein of left atrium" },
      ],
      correctId: "c",
      explanation:
        "The 3–4 anterior cardiac veins ascend over the anterior wall of the right ventricle, cross the coronary sulcus, and open directly into the right atrium.",
      reference: "Vishram Singh Textbook of Anatomy Vol. 1",
    },
    {
      id: "hc-q4",
      cbmeCode: "AN22.2",
      prompt: "The septomarginal trabecula (moderator band) of the right ventricle is clinically important because it conducts the:",
      options: [
        { id: "a", text: "Left anterior fascicle" },
        { id: "b", text: "Right bundle branch of the AV bundle" },
        { id: "c", text: "Sinoatrial nodal fibers" },
        { id: "d", text: "Coronary sinus venous outflow" },
      ],
      correctId: "b",
      explanation:
        "The moderator band bridges the interventricular septum to the base of the anterior papillary muscle, carrying the right bundle branch for coordinated contraction.",
      reference: "Gray's Anatomy for Students · Thorax",
    },
    {
      id: "hc-q5",
      cbmeCode: "AN22.5",
      prompt: "An inferior wall myocardial infarction with second-degree AV block and acute mitral regurgitation from papillary muscle rupture most commonly implicates occlusion of which vessel?",
      options: [
        { id: "a", text: "Left anterior descending artery (LAD)" },
        { id: "b", text: "Right coronary artery (RCA)" },
        { id: "c", text: "Left internal thoracic artery" },
        { id: "d", text: "Diagonal branch of LAD" },
      ],
      correctId: "b",
      explanation:
        "In right-dominant hearts (~85%), the RCA supplies the inferior LV wall, AV node (~80%), and posteromedial papillary muscle via the PDA.",
      reference: "Moore's Clinically Oriented Anatomy · Clinical Box",
    },
  ],
  fsrsConcepts: ["heart", "aorta", "pulmonary-trunk", "superior-vena-cava", "inferior-vena-cava"],
  references: [
    "BD Chaurasia's Human Anatomy, Vol. 1 (Thorax — Heart & Pericardium)",
    "Vishram Singh, Textbook of Anatomy, Vol. 1 (Thorax)",
    "Moore's Clinically Oriented Anatomy, 9th Ed. (Heart & Coronary Vessels)",
    "NMC CBME Competency Curriculum (AN22.1–AN22.5)",
  ],
};
