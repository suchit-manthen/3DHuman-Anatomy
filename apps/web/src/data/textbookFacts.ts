import { SYSTEM_MAP } from "./systems";
import type { ResolvedOrganInfo } from "./types";

export interface TextbookBrief {
  summary: string;
  keyBullets: string[];
  landmarks: string[];
  bloodSupply: string;
  innervation: string;
  attachmentsOrRelations: string;
  clinicalPearl: string;
  referenceSource: string;
}

const CURATED_TEXTBOOK_BRIEFS: Record<string, TextbookBrief> = {
  femur: {
    summary: "Longest, heaviest weight-bearing bone, transferring trunk load from hip to knee.",
    keyBullets: [
      "Neck–shaft angle averages ~126° in adults (slightly smaller in females)",
      "Head articulates with acetabulum; distal condyles form the knee joint",
      "Linea aspera along posterior shaft anchors major thigh muscles",
    ],
    landmarks: ["Femoral head & fovea capitis", "Greater & lesser trochanters", "Linea aspera", "Medial & lateral condyles"],
    bloodSupply: "Medial & lateral circumflex femoral arteries (retinacular branches) and profunda femoris.",
    innervation: "Periosteal twigs from femoral, obturator, and sciatic nerves (Hilton's law).",
    attachmentsOrRelations: "Iliopsoas (lesser trochanter), gluteus medius/minimus (greater trochanter), quadriceps & adductors (shaft).",
    clinicalPearl: "Intracapsular femoral neck fractures disrupt medial circumflex retinacular vessels, risking avascular necrosis of the head.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Gray's Anatomy",
  },
  humerus: {
    summary: "Primary long bone of the arm connecting the glenohumeral shoulder joint to the elbow.",
    keyBullets: [
      "Hemispherical head sits in shallow glenoid fossa for maximal mobility",
      "Spiral (radial) groove runs obliquely across the posterior shaft",
      "Distal trochlea and capitulum articulate with ulna and radius",
    ],
    landmarks: ["Anatomical & surgical necks", "Greater & lesser tubercles", "Deltoid tuberosity", "Radial groove", "Epicondyles"],
    bloodSupply: "Anterior & posterior circumflex humeral arteries; profunda brachii nutrient artery.",
    innervation: "Axillary, radial, ulnar, and musculocutaneous periosteal branches.",
    attachmentsOrRelations: "Rotator cuff (tubercles), deltoid (deltoid tuberosity), pectoralis major & latissimus dorsi (intertubercular sulcus).",
    clinicalPearl: "Surgical neck fractures endanger the axillary nerve; midshaft fractures injure the radial nerve causing wrist drop.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Netter's Atlas",
  },
  cranium: {
    summary: "Rigid neurocranial vault and facial skeleton shielding the brain and special sense organs.",
    keyBullets: [
      "Joined by fibrous sutures (coronal, sagittal, lambdoid) that fuse with age",
      "Pterion marks the thinnest H-shaped junction over the middle meningeal artery",
      "Basal foramina transmit all 12 cranial nerves and internal carotid/vertebral vessels",
    ],
    landmarks: ["Pterion & bregma", "Supraorbital margin", "Mastoid process", "Foramen magnum"],
    bloodSupply: "Middle meningeal artery (dural/diploic) and superficial temporal/occipital scalp arteries.",
    innervation: "Trigeminal nerve (CN V) and upper cervical nerves (C2–C3).",
    attachmentsOrRelations: "Temporalis (temporal fossa), sternocleidomastoid (mastoid process), dura mater firmly adherent internally.",
    clinicalPearl: "Lateral head trauma at the pterion can lacerate the middle meningeal artery, causing an acute epidural hematoma.",
    referenceSource: "Gray's Anatomy · Moore's Clinically Oriented Anatomy",
  },
  mandible: {
    summary: "Only mobile skull bone; houses lower teeth and anchors all four muscles of mastication.",
    keyBullets: [
      "Horseshoe-shaped body meets vertical rami at the gonial angle",
      "Condylar process forms the synovial temporomandibular joint (TMJ)",
      "Mandibular canal transmits inferior alveolar nerve and vessels",
    ],
    landmarks: ["Mental protuberance & foramen", "Mandibular angle", "Coronoid & condylar processes"],
    bloodSupply: "Inferior alveolar artery (branch of maxillary artery) and facial artery periosteal branches.",
    innervation: "Mandibular division of trigeminal nerve (CN V3 — inferior alveolar & mental nerves).",
    attachmentsOrRelations: "Masseter, temporalis, medial & lateral pterygoids; digastric and mylohyoid floor muscles.",
    clinicalPearl: "Because the mandible is a U-shaped ring, blunt trauma frequently causes bilateral ('ring') fractures.",
    referenceSource: "Netter's Atlas · Moore's Clinically Oriented Anatomy",
  },
  sternum: {
    summary: "Flat anterior thoracic shield anchoring clavicles and ribs 1–7 via costal cartilages.",
    keyBullets: [
      "Three fused segments: manubrium, body, and xiphoid process",
      "Sternal angle (of Louis) marks the 2nd rib and T4–T5 vertebral level",
      "Retains active red bone marrow throughout adult life",
    ],
    landmarks: ["Jugular (suprasternal) notch", "Sternal angle (T4–T5)", "Costal notches", "Xiphisternal joint"],
    bloodSupply: "Perforating sternal branches of the internal thoracic arteries.",
    innervation: "Anterior cutaneous branches of intercostal nerves (T2–T6).",
    attachmentsOrRelations: "Pectoralis major, sternocleidomastoid, rectus abdominis; immediately anterior to heart and great vessels.",
    clinicalPearl: "Median sternotomy splits the sternum for open-heart surgery; sternal angle is the primary rib-counting landmark.",
    referenceSource: "Moore's Clinically Oriented Anatomy",
  },
  pelvis: {
    summary: "Weight-transferring bony basin linking the axial spine to both lower limbs.",
    keyBullets: [
      "Each hip bone fuses ilium, ischium, and pubis at the acetabulum",
      "Female pelvis features a wider pelvic inlet, broader subpubic angle (>80°), and shallower cavity",
      "Sacrum transmits vertebral load across strong sacroiliac joints",
    ],
    landmarks: ["Iliac crest & ASIS", "Acetabulum", "Ischial tuberosity & spine", "Pubic symphysis", "Sacral promontory"],
    bloodSupply: "Internal & external iliac, obturator, and superior/inferior gluteal arteries.",
    innervation: "Lumbosacral plexus branches (L4–S4).",
    attachmentsOrRelations: "Abdominal obliques, gluteals, hamstrings, pelvic floor (levator ani); cradles bladder and reproductive organs.",
    clinicalPearl: "Ischial spines mark the narrowest obstetric plane (station 0) and guide pudendal nerve blocks.",
    referenceSource: "Gray's Anatomy · Moore's Clinically Oriented Anatomy",
  },
  "lumbar-spine": {
    summary: "Five massive lower-back vertebrae (L1–L5; L6 variant in VHF) engineered for axial weight bearing.",
    keyBullets: [
      "Kidney-shaped vertebral bodies with thick shock-absorbing intervertebral discs",
      "Sagittal facet joints permit flexion/extension while resisting axial rotation",
      "Spinal cord terminates as conus medullaris at L1–L2; cauda equina continues below",
    ],
    landmarks: ["Vertebral body", "Pedicles & laminae", "Mammillary processes", "Short rectangular spinous process"],
    bloodSupply: "Segmental lumbar arteries arising directly from abdominal aorta.",
    innervation: "Sinuvertebral nerves and medial branches of dorsal rami.",
    attachmentsOrRelations: "Psoas major, quadratus lumborum, erector spinae, thoracolumbar fascia.",
    clinicalPearl: "Lumbar puncture is safely performed at L3–L4 or L4–L5 (supracristal plane) well below the spinal cord tip.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Netter's Atlas",
  },
  trachea: {
    summary: "Flexible fibrocartilaginous windpipe conducting air from the larynx down to the bronchial carina.",
    keyBullets: [
      "16–20 C-shaped hyaline cartilage rings hold the airway permanently open",
      "Posterior trachealis smooth muscle permits esophageal expansion during swallowing",
      "Bifurcates at the sternal angle (T4–T5) into right and left main bronchi",
    ],
    landmarks: ["Cricoid junction (C6)", "Tracheal cartilage rings", "Carina (T4–T5)"],
    bloodSupply: "Inferior thyroid arteries (upper) and bronchial arteries (lower).",
    innervation: "Vagus nerve (CN X, recurrent laryngeal branches) and sympathetic trunk.",
    attachmentsOrRelations: "Anterior to esophagus; thyroid isthmus crosses rings 2–4; aortic arch hugs left distal wall.",
    clinicalPearl: "Because the right main bronchus is wider and more vertical than the left, aspirated foreign bodies lodge on the right.",
    referenceSource: "Gray's Anatomy · Moore's Clinically Oriented Anatomy",
  },
  lungs: {
    summary: "Paired spongy gas-exchange organs housing ~300 million alveoli wrapped in pleural membranes.",
    keyBullets: [
      "Right lung has 3 lobes (superior, middle, inferior); left lung has 2 lobes + cardiac notch",
      "Alveolar-capillary membrane (~0.5 µm) enables passive O₂ uptake and CO₂ release",
      "Surfactant from Type II pneumocytes prevents alveolar collapse at expiration",
    ],
    landmarks: ["Apex & diaphragmatic base", "Oblique & horizontal fissures", "Pulmonary hilum", "Lingula (left)"],
    bloodSupply: "Dual circulation: pulmonary arteries (gas exchange) + bronchial arteries (tissue nourishment).",
    innervation: "Pulmonary plexus (vagal parasympathetic bronchoconstriction; T2–T5 sympathetic bronchodilation).",
    attachmentsOrRelations: "Invested by visceral/parietal pleura; rests directly on the diaphragm domes; flanks the pericardium.",
    clinicalPearl: "Right middle lobe pneumonia and pleural effusions localize reliably using surface fissure lines and costodiaphragmatic recesses.",
    referenceSource: "Guyton & Hall Physiology · Moore's Clinically Oriented Anatomy",
  },
  diaphragm: {
    summary: "Dome-shaped musculotendinous partition separating thorax from abdomen — the primary muscle of inspiration.",
    keyBullets: [
      "Contraction flattens both domes, dropping intrathoracic pressure to draw air into lungs",
      "Three major apertures at T8 (vena cava), T10 (esophagus), and T12 (aorta)",
      "Central cloverleaf tendon fuses superiorly with the fibrous pericardium",
    ],
    landmarks: ["Central tendon", "Right & left crura", "Caval (T8), esophageal (T10) & aortic (T12) hiatuses"],
    bloodSupply: "Pericardiacophrenic, musculophrenic, superior & inferior phrenic arteries.",
    innervation: "Phrenic nerves (C3, C4, C5 — 'C3, 4, 5 keeps the diaphragm alive').",
    attachmentsOrRelations: "Originates from xiphoid, lower 6 costal cartilages, and L1–L3 vertebrae; inserts into central tendon.",
    clinicalPearl: "Diaphragmatic irritation (e.g., subphrenic abscess or gallbladder inflammation) refers sharp pain to the C4 shoulder tip.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Netter's Atlas",
  },
  heart: {
    summary: "Four-chambered muscular pump driving parallel pulmonary and systemic blood circulation.",
    keyBullets: [
      "Right heart pumps deoxygenated blood to lungs at low pressure (~25 mmHg)",
      "Left ventricle thick myocardium (~12–15 mm) generates ~120 mmHg systemic pressure",
      "Intrinsic SA → AV → His–Purkinje conduction coordinates rhythmic systole",
    ],
    landmarks: ["Apex (left 5th ICS, MCL)", "Coronary sulcus", "Anterior interventricular sulcus", "Four cardiac valves"],
    bloodSupply: "Left & right coronary arteries arising from aortic sinuses; drained by coronary sinus.",
    innervation: "Cardiac plexus — vagal slowing (CN X) and T1–T4 sympathetic rate/contractility boost.",
    attachmentsOrRelations: "Enclosed in fibrous/serous pericardium within middle mediastinum between both lungs.",
    clinicalPearl: "Left anterior descending (LAD) coronary occlusion threatens the anterior left ventricular wall and interventricular septum.",
    referenceSource: "Guyton & Hall Physiology · Gray's Anatomy",
  },
  aorta: {
    summary: "Body's largest elastic artery, distributing oxygenated blood from left ventricle to all systemic beds.",
    keyBullets: [
      "Elastic recoil during diastole (Windkessel effect) sustains continuous organ perfusion",
      "Arch gives off brachiocephalic, left common carotid, and left subclavian arteries",
      "Descends through diaphragm at T12 and bifurcates into common iliacs at L4",
    ],
    landmarks: ["Aortic root & sinuses", "Aortic arch", "Aortic hiatus (T12)", "L4 iliac bifurcation"],
    bloodSupply: "Vasa vasorum from adjacent intercostal, bronchial, and lumbar branches.",
    innervation: "Aortic baroreceptor afferents via vagus nerve (CN X) and sympathetic vasomotor plexus.",
    attachmentsOrRelations: "Left recurrent laryngeal nerve loops beneath the aortic arch at the ligamentum arteriosum.",
    clinicalPearl: "An abdominal aortic aneurysm (>5.5 cm) typically arises infrarenally and risks catastrophic retroperitoneal rupture.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Gray's Anatomy",
  },
  stomach: {
    summary: "J-shaped muscular reservoir mixing food with HCl and pepsin into chyme for controlled duodenal release.",
    keyBullets: [
      "Four regions: cardia, fundus, body, and pyloric antrum/sphincter",
      "Three smooth-muscle layers (oblique, circular, longitudinal) power vigorous churning",
      "Parietal cells secrete HCl and intrinsic factor essential for Vitamin B12 absorption",
    ],
    landmarks: ["Lesser & greater curvatures", "Angular incisure", "Gastric rugae", "Pyloric sphincter"],
    bloodSupply: "Celiac trunk arcades: left/right gastric, gastro-omental, and short gastric arteries.",
    innervation: "Vagus nerve (CN X) stimulates acid/motility; celiac plexus (T6–T9) inhibits emptying.",
    attachmentsOrRelations: "Lesser omentum links to liver; greater omentum drapes from greater curvature; pancreas sits posteriorly.",
    clinicalPearl: "Posterior gastric ulcers can erode into the splenic artery running directly behind the lesser sac.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Guyton & Hall",
  },
  liver: {
    summary: "Largest internal organ and metabolic hub: synthesizes bile, detoxifies portal blood, and regulates glucose.",
    keyBullets: [
      "Receives ~75% nutrient-rich blood via hepatic portal vein and ~25% oxygenated via hepatic artery",
      "Divided into 8 surgically independent Couinaud functional segments",
      "Synthesizes plasma proteins (albumin, clotting factors) and secretes bile for fat digestion",
    ],
    landmarks: ["Falciform ligament", "Porta hepatis (portal triad)", "Bare area", "Caudate & quadrate lobes"],
    bloodSupply: "Hepatic portal vein (functional) + proper hepatic artery (nutritive); drained by hepatic veins to IVC.",
    innervation: "Hepatic plexus (celiac sympathetic + vagal parasympathetic); Glisson's capsule is pain-sensitive.",
    attachmentsOrRelations: "Lies beneath right hemidiaphragm; gallbladder rests in inferior cystic fossa.",
    clinicalPearl: "Portal hypertension forces venous blood through esophageal, umbilical, and rectal portosystemic anastomoses.",
    referenceSource: "Gray's Anatomy · Netter's Atlas",
  },
  kidney: {
    summary: "Paired retroperitoneal filters (~1M nephrons each) regulating fluid balance, electrolytes, BP, and RBC production.",
    keyBullets: [
      "Filters ~180 liters of plasma daily, reabsorbing >99% to produce ~1.5 L urine",
      "Cortex holds glomeruli; medullary pyramids funnel urine via papillae into calyces",
      "Secretes renin (BP control), erythropoietin (RBCs), and activates Vitamin D",
    ],
    landmarks: ["Renal hilum (V-A-P anterior→posterior)", "Renal cortex & medullary pyramids", "Renal pelvis"],
    bloodSupply: "Renal arteries directly off abdominal aorta (~20–25% of cardiac output).",
    innervation: "Renal autonomic plexus (T10–L1 sympathetic; vagal parasympathetic).",
    attachmentsOrRelations: "Retroperitoneal at T12–L3 (right slightly lower due to liver); capped by adrenal glands.",
    clinicalPearl: "Kidney stones commonly lodge at 3 narrowings: ureteropelvic junction, pelvic brim, and ureterovesical junction.",
    referenceSource: "Guyton & Hall Physiology · Moore's Clinically Oriented Anatomy",
  },
  uterus: {
    summary: "Thick-walled pear-shaped pelvic organ housing endometrial cycling, embryo implantation, and fetal gestation.",
    keyBullets: [
      "Normally anteverted and anteflexed superior to the urinary bladder",
      "Three walls: functional endometrium, thick smooth-muscle myometrium, outer perimetrium",
      "Stabilized by cardinal, uterosacral, round, and broad ligaments plus pelvic floor",
    ],
    landmarks: ["Fundus", "Body & cavity", "Isthmus", "Cervix & external os"],
    bloodSupply: "Uterine arteries (internal iliac) anastomosing with ovarian arteries.",
    innervation: "Uterovaginal plexus; fundus pain maps to T11–L1, cervical dilation maps to S2–S4.",
    attachmentsOrRelations: "Vesicouterine pouch anteriorly; rectouterine pouch (of Douglas) posteriorly; uterine tubes laterally.",
    clinicalPearl: "The uterine artery crosses directly superior to the ureter ('water under the bridge') ~2 cm lateral to the cervix.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Gray's Anatomy",
  },
  ovary: {
    summary: "Paired female gonads producing mature oocytes and cyclic estrogen and progesterone hormones.",
    keyBullets: [
      "Suspended in the ovarian fossa by mesovarium, suspensory, and proper ovarian ligaments",
      "Releases a mature oocyte each cycle directly into the fimbriated uterine tube",
      "Dual hormonal control drives endometrial growth and secondary sexual traits",
    ],
    landmarks: ["Ovarian cortex & follicles", "Ovarian hilum", "Suspensory & proper ovarian ligaments"],
    bloodSupply: "Ovarian arteries descending directly from abdominal aorta (just below renal arteries).",
    innervation: "Ovarian autonomic plexus (T10–T11 sympathetics, matching embryological origin).",
    attachmentsOrRelations: "Adjacent to external/internal iliac bifurcation and ureter; closely draped by fallopian fimbriae.",
    clinicalPearl: "Ovarian torsion compromises the suspensory ligament pedicle; lymph drains to para-aortic (lumbar) nodes.",
    referenceSource: "Gray's Anatomy · Netter's Atlas",
  },
  "mammary-gland": {
    summary: "Modified apocrine glands embedded in superficial pectoral fascia, structured into 15–20 lobules for lactation.",
    keyBullets: [
      "Each lobule drains via a lactiferous duct and subareolar sinus to the nipple",
      "Cooper's suspensory ligaments tether mammary dermis to deep pectoral fascia",
      "~75% of lymph drains laterally to axillary lymph nodes",
    ],
    landmarks: ["Mammary lobes & alveoli", "Lactiferous ducts & sinuses", "Cooper's suspensory ligaments", "Areola & nipple"],
    bloodSupply: "Internal thoracic perforators, lateral thoracic, and posterior intercostal arteries.",
    innervation: "Anterior & lateral cutaneous branches of intercostal nerves (T4 supplies the nipple).",
    attachmentsOrRelations: "Overlies pectoralis major & serratus anterior from ribs 2–6; retromammary space allows mobility.",
    clinicalPearl: "Shortening of Cooper's ligaments by underlying neoplasm causes skin dimpling; lymph block causes peau d'orange.",
    referenceSource: "Moore's Clinically Oriented Anatomy",
  },
  cerebrum: {
    summary: "Convoluted cerebral hemispheres executing voluntary movement, perception, language, memory, and executive thought.",
    keyBullets: [
      "Four primary lobes (frontal, parietal, temporal, occipital) linked across midline by corpus callosum",
      "Precentral gyrus (primary motor) and postcentral gyrus (primary somatosensory) straddle central sulcus",
      "Outer gray-matter cortex (~2–4 mm) overlies myelinated white-matter tracts",
    ],
    landmarks: ["Central & lateral (Sylvian) sulci", "Precentral & postcentral gyri", "Corpus callosum"],
    bloodSupply: "Anterior, middle, and posterior cerebral arteries fed by the Circle of Willis.",
    innervation: "Intrinsic CNS; surrounding dura mater receives trigeminal (CN V) and C2–C3 sensory fibers.",
    attachmentsOrRelations: "Divided by falx cerebri; rests on anterior/middle cranial fossae and tentorium cerebelli.",
    clinicalPearl: "Middle cerebral artery (MCA) strokes classically cause contralateral face/arm weakness and aphasia (dominant hemisphere).",
    referenceSource: "Snell's Clinical Neuroanatomy · Gray's Anatomy",
  },
  "sciatic-nerve": {
    summary: "Thickest peripheral nerve in the body (L4–S3), driving posterior thigh and entire lower-leg/foot motor-sensory function.",
    keyBullets: [
      "Exits pelvis via greater sciatic foramen almost always inferior to piriformis",
      "Splits near the popliteal fossa into tibial and common fibular (peroneal) nerves",
      "Supplies hamstrings directly and all muscles below the knee via terminal branches",
    ],
    landmarks: ["Greater sciatic foramen", "Infrapiriform exit", "Popliteal bifurcation"],
    bloodSupply: "Arteria comitans nervi ischiadici (branch of inferior gluteal artery).",
    innervation: "Derived from anterior rami of L4, L5, S1, S2, S3 (lumbosacral plexus).",
    attachmentsOrRelations: "Descends midway between ischial tuberosity and greater trochanter deep to gluteus maximus.",
    clinicalPearl: "Intragluteal injections target the superolateral quadrant strictly to avoid injuring the sciatic nerve.",
    referenceSource: "Moore's Clinically Oriented Anatomy · Netter's Atlas",
  },
  "pectoralis-major": {
    summary: "Fan-shaped anterior chest prime mover for humeral adduction, medial rotation, and shoulder flexion.",
    keyBullets: [
      "Two heads (clavicular and sternocostal) twist 180° before inserting into humerus",
      "Forms the anterior wall of the axilla and lateral border of the deltopectoral triangle",
      "Acts as an accessory inspiratory muscle when arms are braced",
    ],
    landmarks: ["Clavicular head", "Sternocostal head", "Intertubercular sulcus insertion"],
    bloodSupply: "Pectoral branch of thoracoacromial trunk and internal thoracic perforators.",
    innervation: "Lateral pectoral nerve (C5–C7) and medial pectoral nerve (C8–T1).",
    attachmentsOrRelations: "Origin: medial clavicle, sternum, costal cartilages 1–6 → Insertion: lateral lip of bicipital groove.",
    clinicalPearl: "Absence of the sternocostal head occurs in Poland syndrome; cephalic vein runs in the adjacent deltopectoral groove.",
    referenceSource: "Moore's Clinically Oriented Anatomy",
  },
};

function trimBullet(text: string, maxLen = 115): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function defaultSystemFacts(info: ResolvedOrganInfo): Pick<TextbookBrief, "bloodSupply" | "innervation" | "attachmentsOrRelations"> {
  switch (info.system) {
    case "skeletal":
      return {
        bloodSupply: "Regional nutrient, metaphyseal, and periosteal arterial branches.",
        innervation: "Rich periosteal nociceptive fibers from adjacent peripheral nerves (Hilton's law).",
        attachmentsOrRelations: `Articulates and anchors adjacent fascia/muscles within ${info.path.slice(-1)[0] || "the skeletal framework"}.`,
      };
    case "muscular":
      return {
        bloodSupply: "Segmental muscular branches of regional named arteries.",
        innervation: "Somatic motor (alpha/gamma) and proprioceptive fibers from regional nerve plexus.",
        attachmentsOrRelations: `Acts across neighboring joints within ${info.path.slice(-1)[0] || "its muscular compartment"}.`,
      };
    case "cardiovascular":
      return {
        bloodSupply: "Endothelial lumen perfusion + vasa vasorum in outer tunica adventitia.",
        innervation: "Sympathetic vasomotor fibers regulating smooth-muscle vessel tone.",
        attachmentsOrRelations: `Travels within neurovascular sheaths serving ${info.path.slice(-1)[0] || "regional tissues"}.`,
      };
    case "nervous":
      return {
        bloodSupply: "Segmental radicular / vasa nervorum microcirculation.",
        innervation: "Conducts bidirectional motor, sensory, or autonomic action potentials.",
        attachmentsOrRelations: `Courses alongside regional vessels and bony foramina in ${info.path.slice(-1)[0] || "the nervous pathway"}.`,
      };
    default:
      return {
        bloodSupply: "Regional visceral arterial branches with paired venous and lymphatic drainage.",
        innervation: "Dual autonomic innervation (sympathetic + parasympathetic visceral fibers).",
        attachmentsOrRelations: `Positioned within ${info.path.join(" › ") || SYSTEM_MAP[info.system]?.name || "its anatomical compartment"}.`,
      };
  }
}

export function getTextbookBrief(info: ResolvedOrganInfo): TextbookBrief {
  if (info.curatedSlug && CURATED_TEXTBOOK_BRIEFS[info.curatedSlug]) {
    return CURATED_TEXTBOOK_BRIEFS[info.curatedSlug];
  }

  const sysName = SYSTEM_MAP[info.system]?.name ?? info.system;
  const hierarchy = info.path.length ? info.path.join(" › ") : sysName;
  const defaults = defaultSystemFacts(info);

  const summary = trimBullet(
    info.description.length > 10 && !info.description.includes("is a segmented anatomical structure")
      ? info.description
      : `${info.displayName} — key ${info.classification.toLowerCase()} component in ${hierarchy}.`,
    155
  );

  const keyBullets: string[] = [
    trimBullet(`Region: ${info.location.replace(/^Anatomical classification:\s*/i, "")}`),
    trimBullet(`Role: ${info.functionText}`),
    trimBullet(
      info.variantNote
        ? "Donor Variant: Unique Visible Human Female L6 anatomy (standard human spine has L1–L5)."
        : `Clinical Note: ${info.clinicalNotes}`
    ),
  ];

  return {
    summary,
    keyBullets,
    landmarks: info.path.length ? info.path : [info.classification, sysName],
    bloodSupply: defaults.bloodSupply,
    innervation: defaults.innervation,
    attachmentsOrRelations: defaults.attachmentsOrRelations,
    clinicalPearl: trimBullet(info.clinicalNotes, 175),
    referenceSource: "Terminologia Anatomica (TA2) · Gray's Anatomy Reference",
  };
}
