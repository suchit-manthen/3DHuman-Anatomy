import type { MuscleInnervationEntry } from "./muscleInnervation.types";

const SRC = "Gray's Anatomy · Moore's Clinically Oriented Anatomy";
const N = (nerve: string, roots: string, details?: string, nerveOrganId?: string): MuscleInnervationEntry => ({
  nerve,
  roots,
  details,
  nerveOrganId,
  source: SRC,
});

export const HEAD_NECK_INNERVATION: Record<string, MuscleInnervationEntry> = {
  // === NECK, HYOID, SCALENES & PREVERTEBRAL ===
  sternocleidomastoid_muscle: N("Accessory nerve (CN XI)", "C1–C5 (spinal root); C2–C3 proprioception", "Motor via spinal root of CN XI; pain/proprioception via cervical plexus C2–C3.", "accessory_nerve_xi"),
  platysma: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Cervical branch of facial nerve descending beneath the mandible.", "facial_nerve_vii"),
  scalenus_anterior_muscle: N("Cervical spinal nerves", "C4–C6 (anterior rami)", "Phrenic nerve descends obliquely across its anterior surface."),
  scalenus_medius_muscle: N("Cervical spinal nerves", "C3–C8 (anterior rami)", "Direct muscular branches from cervical anterior rami."),
  scalenus_posterior_muscle: N("Cervical spinal nerves", "C6–C8 (anterior rami)", "Direct branches from lower cervical anterior rami."),
  longus_colli_muscle: N("Cervical spinal nerves", "C2–C6 (anterior rami)", "Direct prevertebral branches from cervical plexus."),
  longus_capitis_muscle: N("Cervical spinal nerves", "C1–C3 (anterior rami)", "Direct prevertebral branches from upper cervical anterior rami."),
  rectus_anterior_capitis_muscle: N("Cervical spinal nerves", "C1–C2 (anterior rami)", "Loop between anterior rami of C1 and C2."),
  rectus_lateralis_capitis_muscle: N("Cervical spinal nerves", "C1–C2 (anterior rami)", "Loop between anterior rami of C1 and C2."),
  anterior_belly_of_digastric_muscle: N("Mylohyoid nerve (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Branch of inferior alveolar nerve (1st pharyngeal arch derivative).", "posterior_division_of_mandibular_nerve"),
  posterior_belly_of_digastric_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Digastric branch arising near stylomastoid foramen (2nd pharyngeal arch derivative).", "facial_nerve_vii"),
  mylohyoid_muscle: N("Mylohyoid nerve (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Branch of inferior alveolar nerve before it enters the mandibular foramen.", "posterior_division_of_mandibular_nerve"),
  geniohyoid_muscle: N("C1 fibers via hypoglossal nerve (CN XII)", "C1 (anterior ramus)", "Travels piggybacked along CN XII without originating from the hypoglossal nucleus.", "hypoglossal_nerve_xii"),
  stylohyoid_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Stylohyoid branch exiting stylomastoid foramen.", "facial_nerve_vii"),
  sternohyoid_muscle: N("Ansa cervicalis", "C1–C3", "Inferior and superior roots of ansa cervicalis (cervical plexus)."),
  sternothyroid_muscle: N("Ansa cervicalis", "C1–C3", "Branch of the loop of ansa cervicalis."),
  thyrohyoid_muscle: N("C1 fibers via hypoglossal nerve (CN XII)", "C1 (anterior ramus)", "Sole infrahyoid muscle NOT supplied directly by the loop of ansa cervicalis.", "hypoglossal_nerve_xii"),
  omohyoid_muscle: N("Ansa cervicalis", "C1–C3", "Superior belly by superior root (C1); inferior belly by main loop (C1–C3)."),

  // === MASTICATION (CN V3 — 1st pharyngeal arch) ===
  temporalis_muscle: N("Deep temporal nerves (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Anterior division of mandibular nerve (CN V3).", "anterior_division_of_mandibular_nerve"),
  superficial_part_of_masseter: N("Masseteric nerve (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Anterior division of mandibular nerve; passes over mandibular notch.", "anterior_division_of_mandibular_nerve"),
  deep_part_of_masseter: N("Masseteric nerve (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Anterior division of mandibular nerve (CN V3).", "anterior_division_of_mandibular_nerve"),
  medial_pterygoid_muscle: N("Nerve to medial pterygoid (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Main trunk of mandibular nerve prior to division (also supplies tensor veli palatini & tensor tympani).", "motor_root_of_trigeminal_nerve"),
  superior_head_of_lateral_pterygoid_muscle: N("Nerve to lateral pterygoid (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Anterior division of mandibular nerve (CN V3).", "anterior_division_of_mandibular_nerve"),
  inferior_head_of_lateral_pterygoid_muscle: N("Nerve to lateral pterygoid (CN V3)", "Cranial nerve (trigeminal motor; no spinal roots)", "Anterior division of mandibular nerve (CN V3).", "anterior_division_of_mandibular_nerve"),

  // === FACIAL EXPRESSION (CN VII — 2nd pharyngeal arch) ===
  frontalis_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Temporal branch of facial nerve.", "facial_nerve_vii"),
  occipitalis_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Posterior auricular branch of facial nerve.", "facial_nerve_vii"),
  temporoparietalis_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Temporal branch of facial nerve.", "facial_nerve_vii"),
  orbital_part_of_orbicularis_oculi: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Temporal and zygomatic branches (efferent limb of corneal blink reflex).", "facial_nerve_vii"),
  palpebral_part_of_orbicularis_oculi: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Temporal and zygomatic branches (loss causes lagophthalmos in Bell's palsy).", "facial_nerve_vii"),
  corrugator_supercilii: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Temporal branch of facial nerve.", "facial_nerve_vii"),
  procerus_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Temporal, zygomatic, or buccal branches of facial nerve.", "facial_nerve_vii"),
  nasalis_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Superior buccal branch (and zygomatic twigs).", "facial_nerve_vii"),
  depressor_septi_nasi: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Superior buccal branch of facial nerve.", "facial_nerve_vii"),
  levator_nasolabialis: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Zygomatic and buccal branches of facial nerve.", "facial_nerve_vii"),
  bucinator: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Buccal branch of facial nerve (motor); buccal nerve (CN V3) is ONLY sensory to cheek mucosa.", "facial_nerve_vii"),
  zygomaticus_major_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Zygomatic and buccal branches of facial nerve.", "facial_nerve_vii"),
  zygomaticus_minor_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Zygomatic and buccal branches of facial nerve.", "facial_nerve_vii"),
  levator_labii_superioris: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Zygomatic and buccal branches of facial nerve.", "facial_nerve_vii"),
  levator_anguli_oris: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Buccal and zygomatic branches of facial nerve.", "facial_nerve_vii"),
  depressor_anguli_oris: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Marginal mandibular and buccal branches of facial nerve.", "facial_nerve_vii"),
  depressor_labii_inferioris: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Marginal mandibular branch of facial nerve.", "facial_nerve_vii"),
  mentalis_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Marginal mandibular branch of facial nerve.", "facial_nerve_vii"),
  risorius_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Buccal branch of facial nerve.", "facial_nerve_vii"),
  orbicularis_oris_muscle: N("Facial nerve (CN VII)", "Cranial nerve (no spinal roots)", "Buccal and marginal mandibular branches of facial nerve.", "facial_nerve_vii"),

  // === EXTRAOCULAR ===
  levator_palpebrae_superioris: N("Oculomotor nerve (CN III)", "Cranial nerve (no spinal roots)", "Superior division of CN III (superior tarsal/Müller's muscle receives sympathetics).", "oculomotor_nerve_iii"),
  superior_rectus_muscle: N("Oculomotor nerve (CN III)", "Cranial nerve (no spinal roots)", "Superior division of CN III (SO4 LR6 rest 3).", "oculomotor_nerve_iii"),
  inferior_rectus_muscle: N("Oculomotor nerve (CN III)", "Cranial nerve (no spinal roots)", "Inferior division of CN III.", "oculomotor_nerve_iii"),
  medial_rectus_muscle: N("Oculomotor nerve (CN III)", "Cranial nerve (no spinal roots)", "Inferior division of CN III.", "oculomotor_nerve_iii"),
  lateral_rectus_muscle: N("Abducens nerve (CN VI)", "Cranial nerve (no spinal roots)", "Enters orbit inside common tendinous ring ('LR6').", "abducens_nerve_vi"),
  superior_oblique_muscle: N("Trochlear nerve (CN IV)", "Cranial nerve (no spinal roots)", "Only cranial nerve exiting dorsally from brainstem ('SO4').", "trochlear_nerve_iv"),
  inferior_oblique_muscle: N("Oculomotor nerve (CN III)", "Cranial nerve (no spinal roots)", "Inferior division of CN III (also supplies ciliary ganglion).", "oculomotor_nerve_iii"),

  // === TONGUE, PHARYNX & LARYNX ===
  genioglossus_muscle: N("Hypoglossal nerve (CN XII)", "Cranial nerve (no spinal roots)", "Palsy deviates protruded tongue toward the side of the lesion ('licks the lesion').", "hypoglossal_nerve_xii"),
  hyoglossus_muscle: N("Hypoglossal nerve (CN XII)", "Cranial nerve (no spinal roots)", "Runs on lateral surface of hyoglossus with lingual vein.", "hypoglossal_nerve_xii"),
  superior_pharyngeal_constrictor: N("Vagus nerve (CN X) via pharyngeal plexus", "Cranial nerve (no spinal roots)", "Motor fibers originate from nucleus ambiguus.", "vagus_nerve_x"),
  middle_pharyngeal_constrictor: N("Vagus nerve (CN X) via pharyngeal plexus", "Cranial nerve (no spinal roots)", "Motor fibers via pharyngeal branch of vagus nerve.", "vagus_nerve_x"),
  inferior_pharyngeal_constrictor: N("Vagus nerve (CN X)", "Cranial nerve (no spinal roots)", "Pharyngeal plexus plus external branch of superior laryngeal and recurrent laryngeal nerves.", "vagus_nerve_x"),
  stylopharyngeus_muscle: N("Glossopharyngeal nerve (CN IX)", "Cranial nerve (no spinal roots)", "Sole pharyngeal muscle innervated by CN IX (3rd pharyngeal arch derivative).", "glossopharyngeal_nerve_ix"),
  palatopharyngeus_muscle: N("Vagus nerve (CN X) via pharyngeal plexus", "Cranial nerve (no spinal roots)", "Motor fibers from nucleus ambiguus via pharyngeal branch of CN X.", "vagus_nerve_x"),
  posterior_crico_arytenoid_muscle: N("Recurrent laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Inferior laryngeal branch; sole abductor of the vocal folds.", "vagus_nerve_x"),
  lateral_crico_arytenoid_muscle: N("Recurrent laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Inferior laryngeal branch (adducts vocal folds).", "vagus_nerve_x"),
  transverse_arytenoid_muscle: N("Recurrent laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Inferior laryngeal branch (adducts posterior glottis).", "vagus_nerve_x"),
  ary_epiglottic_part_of_oblique_arytenoid_muscle: N("Recurrent laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Inferior laryngeal branch (narrows laryngeal inlet).", "vagus_nerve_x"),
  external_part_of_thyro_arytenoid_muscle: N("Recurrent laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Inferior laryngeal branch (relaxes vocal folds).", "vagus_nerve_x"),
  thyro_epiglottic_part_of_thyro_arytenoid_muscle: N("Recurrent laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Inferior laryngeal branch (widens laryngeal inlet).", "vagus_nerve_x"),
  oblique_part_of_cricothyroid_muscle: N("External branch of superior laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Sole intrinsic laryngeal muscle NOT supplied by recurrent laryngeal nerve (tenses vocal cords for high pitch).", "vagus_nerve_x"),
  straight_part_of_cricothyroid_muscle: N("External branch of superior laryngeal nerve (CN X)", "Cranial nerve (no spinal roots)", "Sole intrinsic laryngeal muscle NOT supplied by recurrent laryngeal nerve (tenses vocal cords).", "vagus_nerve_x"),
};
