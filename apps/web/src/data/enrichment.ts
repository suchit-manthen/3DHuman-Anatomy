import { STRUCTURE_CONCEPTS } from "./concepts";
import { SYSTEM_MAP } from "./systems";
import { buildCompleteFemaleManifest } from "../scene/femaleComposite";
import type { AtlasManifest, Laterality, ManifestOrgan, MicroInsetSlug, ResolvedOrganInfo, SexModel, StructureConcept, SystemSlug } from "./types";

const manifestCache = new Map<SexModel, Promise<AtlasManifest>>();

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  return (await res.json()) as T;
}

export function fetchAtlasManifest(sex: SexModel): Promise<AtlasManifest> {
  const existing = manifestCache.get(sex);
  if (existing) return existing;
  const promise =
    sex === "female"
      ? Promise.all([
          fetchJson<AtlasManifest>("/models/female/manifest_female.json"),
          fetchJson<AtlasManifest>("/models/male/manifest.json"),
        ]).then(([femaleHra, maleRef]) => buildCompleteFemaleManifest(femaleHra, maleRef))
      : fetchJson<AtlasManifest>("/models/male/manifest.json");
  manifestCache.set(sex, promise);
  return promise;
}

export function inferLaterality(organId: string, nameEn: string): Laterality {
  if (/_(l|ol|el)$/i.test(organId) || /\(left\)/i.test(nameEn) || /\bleft\b/i.test(nameEn)) return "left";
  if (/_(r|or|er)$/i.test(organId) || /\(right\)/i.test(nameEn) || /\bright\b/i.test(nameEn)) return "right";
  return "midline";
}

function cleanBaseName(name: string): string {
  return name.replace(/\s*\((left|right)\)\s*$/i, "").trim();
}

function findMatchingCuratedConcept(organ: ManifestOrgan): StructureConcept | undefined {
  const lowerName = cleanBaseName(organ.name_en).toLowerCase();
  const lowerId = organ.organ_id.toLowerCase();
  const joinedPath = organ.path.join(" ").toLowerCase();

  // Direct exact or high-confidence match against curated clinical entries
  for (const c of STRUCTURE_CONCEPTS) {
    const cSlug = c.slug.replace(/-/g, " ");
    const cName = c.canonicalName.toLowerCase();
    if (lowerName === cName || lowerName === cSlug || lowerId === c.slug.replace(/-/g, "_")) {
      return c;
    }
  }

  // Targeted anatomical mappings for real Z-Anatomy / HRA fine sub-structures
  const rules: [RegExp, string][] = [
    // Guard lymphatic nodes FIRST so paratracheal/pericardial nodes never hijack into trachea/heart
    [/\b(?:lymph|thoracic duct)\b|(?:^|[_\s])nodes?(?:$|[_\s])/, "lymph-nodes"],
    // Guard brain ventricles BEFORE cardiac ventricle rule
    [/(?:lateral|third|fourth)\s+ventricle|(?:lateral|third|fourth)_ventricle|ventricle of brain|cerebral ventricle/, "cerebrum"],
    // Guard adrenal/suprarenal BEFORE renal/kidney rule (and exclude liver impression)
    [/(?:suprarenal|adrenal)(?!.*impression)/, "adrenal-gland"],
    // Guard visceral impressions before parent organ rules
    [/impression of spleen|impression_of_spleen/, "spleen"],
    [/impression of liver|impression_of_liver/, "liver"],
    [/\bfemur\b/, "femur"],
    [/\bhumerus\b/, "humerus"],
    [/\bradius\b/, "radius"],
    [/\bulna\b/, "ulna"],
    [/\btibia\b/, "tibia"],
    [/\bfibula\b/, "fibula"],
    [/\bpatella\b/, "patella"],
    [/\bclavicle\b/, "clavicle"],
    [/\bscapula\b/, "scapula"],
    [/\bsternum\b|manubrium|xiphoid/, "sternum"],
    [/\bmandible\b/, "mandible"],
    [/\brib\b|\bcosta/, "rib-cage"],
    [/\bhip bone\b|\bsacrum\b|\bilium\b|\bischium\b|\bpubis\b/, "pelvis"],
    [/cervical vertebra|atlas \(c1\)|axis \(c2\)/, "cervical-spine"],
    [/thoracic vertebra/, "thoracic-spine"],
    [/lumbar vertebra|vertebra_l/, "lumbar-spine"],
    [/frontal bone|parietal bone|occipital bone|temporal bone|sphenoid|ethmoid|maxilla|zygomatic/, "cranium"],
    [/carpal|metacarpal|phalanx.*hand|scaphoid|lunate/, "hand"],
    [/tarsal|metatarsal|calcaneus|talus|phalanx.*foot/, "foot"],
    [/sternocleidomastoid/, "sternocleidomastoid"],
    [/trapezius/, "trapezius"],
    [/deltoid/, "deltoid"],
    [/pectoralis major/, "pectoralis-major"],
    [/biceps brachii/, "biceps-brachii"],
    [/triceps brachii/, "triceps-brachii"],
    [/rectus abdominis/, "rectus-abdominis"],
    [/latissimus dorsi/, "latissimus-dorsi"],
    [/diaphragm/, "diaphragm"],
    [/gluteus maximus/, "gluteus-maximus"],
    [/rectus femoris|vastus lateralis|vastus medialis|vastus intermedius|quadriceps/, "quadriceps"],
    [/biceps femoris|semitendinosus|semimembranosus|hamstring/, "hamstrings"],
    [/gastrocnemius|soleus|calcaneal tendon/, "gastrocnemius"],
    [/atrium|ventricle|myocardium|pericard|coronary(?!\s+ligament|_ligament)|\bheart\b/, "heart"],
    [/\baorta\b|aortic arch/, "aorta"],
    [/pulmonary trunk|pulmonary artery/, "pulmonary-trunk"],
    [/carotid artery/, "carotid-artery"],
    [/subclavian artery|brachial artery/, "subclavian-artery"],
    [/femoral artery|external iliac artery|common iliac artery/, "femoral-artery"],
    [/superior vena cava/, "superior-vena-cava"],
    [/inferior vena cava/, "inferior-vena-cava"],
    [/jugular vein/, "jugular-vein"],
    [/femoral vein/, "femoral-vein"],
    [/cerebr|frontal lobe|parietal lobe|temporal lobe|occipital lobe|gyrus|corpus callosum/, "cerebrum"],
    [/cerebell/, "cerebellum"],
    [/brainstem|pons|medulla oblongata|midbrain/, "brainstem"],
    [/spinal cord/, "spinal-cord"],
    [/median nerve/, "median-nerve"],
    [/ulnar nerve/, "ulnar-nerve"],
    [/radial nerve/, "radial-nerve"],
    [/sciatic nerve/, "sciatic-nerve"],
    [/femoral nerve/, "femoral-nerve"],
    [/larynx|thyroid cartilage|cricoid|epiglottis/, "larynx"],
    // Intrapulmonary lobar/segmental bronchi belong to lungs, not trachea
    [/(?:lobar|segmental|intermediate)[_\s]+bronchus|bronchus[_\s]+of[_\s]+.*lung/, "lungs"],
    [/trachea|bronchus/, "trachea"],
    [/\blung\b/, "lungs"],
    [/esophagus|oesophagus/, "esophagus"],
    [/\bliver\b|hepatic/, "liver"],
    [/gallbladder|cystic duct|bile duct/, "gallbladder"],
    [/\bstomach\b|gastric/, "stomach"],
    [/pancreas/, "pancreas"],
    [/duodenum|jejunum|ileum|small intestine/, "small-intestine"],
    [/colon|cecum|rectum|appendix|large intestine/, "large-intestine"],
    [/\bkidney\b|renal/, "kidney"],
    [/\bureter\b/, "ureter"],
    [/bladder/, "urinary-bladder"],
    [/prostate/, "prostate"],
    [/testis|epididymis/, "testis"],
    [/uterus|cervix|endometrium|myometrium/, "uterus"],
    [/\bovary\b|ovarian/, "ovary"],
    [/breast|mammary/, "mammary-gland"],
    [/hypophysis|pituitary/, "pituitary"],
    [/thyroid gland|parathyroid/, "thyroid-gland"],
    [/\bspleen\b/, "spleen"],
    [/\bthymus\b/, "thymus"],
    [/skin|integument|cutis/, "skin-envelope"],
  ];

  const hay = `${lowerName} ${lowerId} ${joinedPath}`;
  for (const [re, slug] of rules) {
    if (re.test(hay)) {
      if (slug === "lymph-nodes" && organ.system !== "lymphatic") continue;
      if (slug === "kidney" && organ.system === "endocrine") continue;
      return STRUCTURE_CONCEPTS.find((c) => c.slug === slug);
    }
  }
  return undefined;
}

function inferMicroInset(system: SystemSlug, name: string): MicroInsetSlug | undefined {
  const lower = name.toLowerCase();
  if (system === "integumentary" || system === "regional" || /\bskin\b/.test(lower)) return "skin-strata";
  if (system === "cardiovascular") return "capillary-bed";
  if (system === "renal" && /kidney|renal/.test(lower)) return "nephron";
  if (system === "respiratory" && /lung|bronch/.test(lower)) return "alveolus";
  if (system === "lymphatic") return "lymph-node";
  return undefined;
}

export function resolveOrganInfo(
  organ: ManifestOrgan,
  manifest: AtlasManifest,
  meshExtras?: Record<string, unknown>
): ResolvedOrganInfo {
  const curated = findMatchingCuratedConcept(organ);
  const sysMeta = SYSTEM_MAP[organ.system];
  const latin = (organ.ta2_latin || "").replace(/^\(|\)$/g, "").trim();
  const groupTrail = organ.path.length ? organ.path.join(" › ") : sysMeta.name;

  // Extract verified FMA / UBERON ontology IDs embedded in NIH HRA GLBs
  let fmaId: string | null = curated?.fmaId ?? null;
  let uberonId: string | null = curated?.uberonId ?? null;
  const rawOnto = typeof meshExtras?.ontologyid === "string" ? meshExtras.ontologyid : "";
  if (rawOnto.startsWith("FMA:")) fmaId = rawOnto;
  if (rawOnto.startsWith("UBERON:")) uberonId = rawOnto;

  const isUterineTube = /uterine tube|fallopian|fimbriae|ampulla of uterine/.test(`${organ.organ_id} ${organ.name_en}`.toLowerCase());
  const isL6 = manifest.gender_model === "female" && /vertebra_l6|l6/i.test(`${organ.organ_id} ${organ.name_en}`);
  const variantNote = isL6
    ? "Anatomical donor variant: The NLM Visible Human Female reference subject uniquely has a 6th lumbar vertebra (L6). Standard human anatomy has 5 lumbar vertebrae (L1–L5)."
    : undefined;

  return {
    organId: organ.organ_id,
    displayName: organ.name_en,
    latinName: latin || curated?.latinName || "",
    system: organ.system,
    laterality: inferLaterality(organ.organ_id, organ.name_en),
    path: organ.path,
    classification: organ.path[organ.path.length - 1] || curated?.classification || sysMeta.shortName,
    location: isUterineTube
      ? "Extends laterally from the uterine cornu to the ovary within the superior free margin of the broad ligament."
      : curated?.location || `Anatomical classification: ${groupTrail} (${sysMeta.name}).`,
    description: isUterineTube
      ? "Paired muscular, ciliated conduit (~10 cm) subdivided into infundibulum (with fimbriae), ampulla, isthmus, and intramural part."
      : curated?.description ||
        `${organ.name_en}${latin ? ` (${latin})` : ""} is a segmented anatomical structure belonging to ${groupTrail} in the ${sysMeta.name}.`,
    functionText: isUterineTube
      ? "Captures the ovulated oocyte via fimbriae, hosts fertilization in the ampulla, and transports the embryo to the uterus."
      : curated?.function ||
        `Contributes to the structural and physiological organization of ${groupTrail}. Use Isolate, Ghost, or Cross-Section tools to examine its 3D spatial relationships.`,
    clinicalNotes: isUterineTube
      ? "The ampulla is the most common site of both normal fertilization and ectopic (tubal) pregnancy."
      : curated?.clinicalNotes ||
        "Examine adjacent neurovascular bundles and bony landmarks using Ghost (X) and Cross-Section slicing to appreciate clinical surgical relations.",
    relations: curated?.relations ?? [],
    microInset: curated?.microInset ?? inferMicroInset(organ.system, organ.name_en),
    fmaId,
    uberonId,
    sourceCredit: organ.sourceCredit ?? manifest.credit,
    license: organ.sourceLicense ?? manifest.license,
    reviewStatus: curated ? "seed_reference" : "atlas_taxonomy",
    variantNote,
    curatedSlug: curated?.slug,
  };
}
