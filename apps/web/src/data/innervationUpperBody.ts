import type { MuscleInnervationEntry } from "./muscleInnervation.types";

const SRC = "Gray's Anatomy · Moore's Clinically Oriented Anatomy";
const N = (nerve: string, roots: string, details?: string, nerveOrganId?: string): MuscleInnervationEntry => ({
  nerve,
  roots,
  details,
  nerveOrganId,
  source: SRC,
});

export const UPPER_BODY_INNERVATION: Record<string, MuscleInnervationEntry> = {
  // === DELTOID & SHOULDER GIRDLE ===
  deltoid_muscle: N("Axillary nerve", "C5–C6", "Terminal branch of posterior cord of brachial plexus; exits quadrangular space.", "axillary_nerve"),
  clavicular_part_of_deltoid_muscle: N("Axillary nerve", "C5–C6", "Anterior branch of axillary nerve supplying clavicular (anterior) fibers.", "axillary_nerve"),
  acromial_part_of_deltoid_muscle: N("Axillary nerve", "C5–C6", "Anterior branch of axillary nerve winding around the surgical neck of humerus.", "axillary_nerve"),
  scapular_spinal_part_of_deltoid_muscle: N("Axillary nerve", "C5–C6", "Posterior branch of axillary nerve (also supplies teres minor and upper lateral brachial cutaneous nerve).", "axillary_nerve"),

  // === PECTORAL & THORACOAPPENDICULAR ===
  clavicular_head_of_pectoralis_major_muscle: N("Lateral pectoral nerve", "C5–C7", "Arises from lateral cord of brachial plexus; pierces clavipectoral fascia (dual supply with medial pectoral nerve to inferior head).", "lateral_pectoral_nerve"),
  sternocostal_head_of_pectoralis_major_muscle: N("Lateral & medial pectoral nerves", "C5–T1", "Dual innervation: C5–C7 (lateral pectoral) to superior fibers and C8–T1 (medial pectoral, piercing pectoralis minor) to inferior fibers.", "medial_pectoral_nerve"),
  abdominal_part_of_pectoralis_major_muscle: N("Medial pectoral nerve", "C8–T1", "Arises from medial cord of brachial plexus; pierces pectoralis minor to enter the lower abdominal fibers.", "medial_pectoral_nerve"),
  pectoralis_minor_muscle: N("Medial pectoral nerve", "C8–T1", "Branch of medial cord; enters and pierces pectoralis minor en route to lower pectoralis major.", "medial_pectoral_nerve"),
  subclavius_muscle: N("Nerve to subclavius (subclavian nerve)", "C5–C6", "Branch of the superior trunk of the brachial plexus (Erb's point region)."),
  serratus_anterior_muscle: N("Long thoracic nerve", "C5–C7", "Arises directly from anterior rami of C5, C6, and C7; injury causes winged scapula.", "long_thoracic_nerve"),

  // === TRAPEZIUS & AXIOSCAPULAR BACK ===
  descending_part_of_trapezius_muscle: N("Accessory nerve (CN XI)", "C1–C5 (spinal root); C3–C4 proprioception", "Motor via spinal root of CN XI; pain/proprioception via cervical plexus C3–C4.", "accessory_nerve_xi"),
  transverse_part_of_trapezius_muscle: N("Accessory nerve (CN XI)", "C1–C5 (spinal root); C3–C4 proprioception", "Motor via spinal root of CN XI; cervical plexus C3–C4 supplies proprioception.", "accessory_nerve_xi"),
  ascending_part_of_trapezius_muscle: N("Accessory nerve (CN XI)", "C1–C5 (spinal root); C3–C4 proprioception", "Motor via spinal root of CN XI; cervical plexus C3–C4 supplies proprioception.", "accessory_nerve_xi"),
  latissimus_dorsi_muscle: N("Thoracodorsal nerve (middle subscapular)", "C6–C8", "Branch of posterior cord of brachial plexus accompanying thoracodorsal vessels.", "thoracodorsal_nerve"),
  levator_scapulae: N("Dorsal scapular nerve & cervical plexus", "C3–C5", "Anterior rami of C3–C4 (direct cervical branches) and dorsal scapular nerve (C5).", "dorsal_scapular_nerve"),
  rhomboid_minor_muscle: N("Dorsal scapular nerve", "C4–C5", "Primarily C5 root; pierces middle scalene and runs deep to levator scapulae and rhomboids.", "dorsal_scapular_nerve"),
  rhomboid_major_muscle: N("Dorsal scapular nerve", "C4–C5", "Primarily C5 root; runs along medial border of scapula accompanied by dorsal scapular artery.", "dorsal_scapular_nerve"),

  // === ROTATOR CUFF & SCAPULOHUMERAL ===
  supraspinatus_muscle: N("Suprascapular nerve", "C5–C6", "Branch of superior trunk; passes beneath superior transverse scapular ligament through suprascapular notch.", "suprascapular_nerve"),
  infraspinatus_muscle: N("Suprascapular nerve", "C5–C6", "Continues past spinoglenoid notch to supply infraspinatus.", "suprascapular_nerve"),
  teres_minor_muscle: N("Axillary nerve", "C5–C6", "Posterior branch of axillary nerve within the quadrangular space.", "axillary_nerve"),
  teres_major_muscle: N("Lower (inferior) subscapular nerve", "C5–C6", "Branch of posterior cord of brachial plexus (C5–C6, occasionally C7).", "inferior_subscapular_nerve"),
  subscapularis_muscle: N("Upper & lower subscapular nerves", "C5–C6", "Branches of posterior cord; upper subscapular supplies superior belly, lower supplies inferior belly.", "superior_subscapular_nerve"),

  // === ARM (BRACHIUM) ===
  biceps_brachii_muscle: N("Musculocutaneous nerve", "C5–C6", "Terminal branch of lateral cord; pierces coracobrachialis before running between biceps and brachialis.", "musculocutaneous_nerve"),
  long_head_of_biceps_brachii: N("Musculocutaneous nerve", "C5–C6", "Lateral cord branch; tests the C5–C6 biceps tendon reflex.", "musculocutaneous_nerve"),
  short_head_of_biceps_brachii: N("Musculocutaneous nerve", "C5–C6", "Lateral cord branch; continues distally as the lateral antebrachial cutaneous nerve.", "musculocutaneous_nerve"),
  coracobrachialis_muscle: N("Musculocutaneous nerve", "C5–C7", "Pierces the belly of coracobrachialis shortly after branching from the lateral cord.", "musculocutaneous_nerve"),
  brachialis_muscle: N("Musculocutaneous nerve (radial contribution)", "C5–C6 (C7)", "Dual supply: musculocutaneous nerve (primary flexor motor, C5–C6) plus minor lateral radial nerve branch (C7).", "musculocutaneous_nerve"),
  long_head_of_triceps_brachii: N("Radial nerve", "C6–C8", "Muscular branches arising in the axilla/proximal arm (C7 dominant; triceps reflex tests C7).", "radial_nerve"),
  lateral_head_of_triceps_brachii: N("Radial nerve", "C6–C8", "Muscular branches given off within the radial (spiral) groove of the humerus.", "radial_nerve"),
  medial_head_of_triceps_brachii: N("Radial nerve", "C6–C8", "Branches in the radial groove; extends distally to supply anconeus as well.", "radial_nerve"),
  anconeus_muscle: N("Radial nerve", "C7–C8 (C6)", "Continuation of branch to the medial head of triceps brachii.", "radial_nerve"),

  // === ANTERIOR FOREARM ===
  superficial_head_of_pronator_teres: N("Median nerve", "C6–C7", "Direct muscular branch given off just before median nerve passes between the two heads.", "median_nerve"),
  deep_head_of_pronator_teres: N("Median nerve", "C6–C7", "Median nerve typically travels between superficial and deep heads (pronator syndrome site).", "median_nerve"),
  flexor_carpi_radialis: N("Median nerve", "C6–C7", "Direct branch in the proximal anterior forearm.", "median_nerve"),
  palmaris_longus_muscle: N("Median nerve", "C7–C8", "Direct branch in the proximal anterior forearm.", "median_nerve"),
  humeral_head_of_flexor_carpi_ulnaris: N("Ulnar nerve", "C7–T1 (C8 dominant)", "Enters forearm between humeral and ulnar heads (cubital tunnel).", "ulnar_nerve"),
  ulnar_head_of_flexor_carpi_ulnaris: N("Ulnar nerve", "C7–T1 (C8 dominant)", "One of only 1.5 anterior forearm muscles supplied by the ulnar nerve.", "ulnar_nerve"),
  humero_ulnar_head_of_flexor_digitorum_superficialis: N("Median nerve", "C7–T1 (C8 dominant)", "Direct muscular branches from median nerve as it descends deep to the fibrous arch.", "median_nerve"),
  radial_head_of_flexor_digitorum_superficialis: N("Median nerve", "C7–T1 (C8 dominant)", "Median nerve passes deep to the fibrous arch connecting both heads of FDS.", "median_nerve"),
  flexor_digitorum_profundus: N("Median (AIN) & ulnar nerves", "C8–T1", "Dual innervation: anterior interosseous nerve (median) to index/middle (digits 2–3); ulnar nerve to ring/little (digits 4–5).", "median_nerve"),
  flexor_pollicis_longus: N("Anterior interosseous nerve (median)", "C8–T1", "Deep branch of median nerve descending on the interosseous membrane.", "median_nerve"),
  pronator_quadratus: N("Anterior interosseous nerve (median)", "C8–T1", "Terminal motor branch of AIN deep to flexor tendons.", "median_nerve"),

  // === POSTERIOR FOREARM ===
  brachioradialis_muscle: N("Radial nerve", "C5–C6 (C7)", "Branch arises proximal to the lateral epicondyle (above radial tunnel bifurcation).", "radial_nerve"),
  extensor_carpi_radialis_longus: N("Radial nerve", "C6–C7", "Branch arises directly from main radial nerve trunk proximal to lateral epicondyle.", "radial_nerve"),
  extensor_carpi_radialis_brevis: N("Deep branch of radial nerve (PIN)", "C7–C8", "Occasionally arises from main radial nerve or superficial branch near elbow.", "radial_nerve"),
  extensor_digitorum: N("Posterior interosseous nerve (radial)", "C7–C8", "Continuation of deep branch of radial nerve after piercing supinator.", "radial_nerve"),
  extensor_digiti_minimi: N("Posterior interosseous nerve (radial)", "C7–C8", "Deep posterior forearm branch of radial nerve.", "radial_nerve"),
  humeral_head_of_extensor_carpi_ulnaris: N("Posterior interosseous nerve (radial)", "C7–C8", "Supplies both heads of extensor carpi ulnaris.", "radial_nerve"),
  ulnar_head_of_extensor_carpi_ulnaris: N("Posterior interosseous nerve (radial)", "C7–C8", "Distal to supinator canal (arcade of Frohse).", "radial_nerve"),
  supinator: N("Deep branch of radial nerve (PIN)", "C7–C8 (C6)", "Pierces between superficial and deep layers of supinator under the arcade of Frohse.", "radial_nerve"),
  abductor_pollicis_longus: N("Posterior interosseous nerve (radial)", "C7–C8", "Deep outcropping thumb muscle branch.", "radial_nerve"),
  extensor_pollicis_brevis: N("Posterior interosseous nerve (radial)", "C7–C8", "Deep outcropping thumb muscle branch.", "radial_nerve"),
  extensor_pollicis_longus: N("Posterior interosseous nerve (radial)", "C7–C8", "Deep outcropping thumb muscle branch.", "radial_nerve"),
  extensor_indicis: N("Posterior interosseous nerve (radial)", "C7–C8", "Distal terminal motor twig of posterior interosseous nerve.", "radial_nerve"),

  // === INTRINSIC HAND ===
  abductor_pollicis_brevis: N("Recurrent branch of median nerve", "C8–T1", "Classic superficial 'million-dollar nerve' curving around distal flexor retinaculum.", "median_nerve"),
  opponens_pollicis_muscle: N("Recurrent branch of median nerve", "C8–T1", "Thenar motor branch of median nerve (lost in severe carpal tunnel syndrome).", "median_nerve"),
  superficial_head_of_flexor_pollicis_brevis: N("Recurrent branch of median nerve", "C8–T1", "Classic dual innervation muscle: median to superficial head, ulnar to deep head.", "median_nerve"),
  deep_head_of_flexor_pollicis_brevis: N("Deep branch of ulnar nerve", "C8–T1", "Classic dual innervation: deep head is supplied by deep ulnar branch.", "ulnar_nerve"),
  oblique_head_of_adductor_pollicis: N("Deep branch of ulnar nerve", "C8–T1", "Terminal motor branch of ulnar nerve (Froment's sign tests adductor pollicis).", "ulnar_nerve"),
  transverse_head_of_adductor_pollicis: N("Deep branch of ulnar nerve", "C8–T1", "Deep palmar branch of ulnar nerve.", "ulnar_nerve"),
  abductor_digiti_minimi_of_hand: N("Deep branch of ulnar nerve", "C8–T1", "Hypothenar branch arising distal to Guyon's canal.", "ulnar_nerve"),
  flexor_digiti_minimi_of_hand: N("Deep branch of ulnar nerve", "C8–T1", "Hypothenar motor branch.", "ulnar_nerve"),
  opponens_digiti_minimi_muscle_of_hand: N("Deep branch of ulnar nerve", "C8–T1", "Hypothenar motor branch piercing between flexor and abductor digiti minimi.", "ulnar_nerve"),
  lumbrical_muscles_of_hand: N("Median (1st–2nd) & ulnar (3rd–4th) nerves", "C8–T1", "Lateral two (1st–2nd) via digital branches of median nerve; medial two (3rd–4th) via deep branch of ulnar nerve.", "median_nerve"),
  dorsal_interossei_muscles_of_hand: N("Deep branch of ulnar nerve", "C8–T1", "Supplies all four dorsal interossei (DAB: Dorsal ABduct).", "ulnar_nerve"),
  palmar_interossei_muscles: N("Deep branch of ulnar nerve", "C8–T1", "Supplies all palmar interossei (PAD: Palmar ADduct).", "ulnar_nerve"),
};
