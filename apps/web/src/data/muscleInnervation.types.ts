export interface MuscleInnervationEntry {
  /** Specific nerve(s) providing motor supply to the muscle */
  nerve: string;
  /** Corresponding spinal nerve roots (e.g. "C5–C6"), or cranial nerve notation when non-spinal */
  roots: string;
  /** Relevant motor branches, subdivisions, dual innervation, or classic clinical notes */
  details?: string;
  /** Optional base organ_id in the nervous system manifest (without _l/_r) for clickable 3D jump */
  nerveOrganId?: string;
  /** Textbook reference source */
  source?: string;
}
