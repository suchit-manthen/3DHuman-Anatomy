import type { ResolvedOrganInfo, SexModel } from "./types";

export interface AnatomicalSize {
  label: string;
  cm: number;
  inches: number;
  formatted: string;
  note?: string;
}

interface SizeEntry {
  label: string;
  maleCm?: number;
  femaleCm?: number;
  note?: string;
}

export function formatCmAndIn(cm: number): string {
  const inches = Math.round((cm / 2.54) * 10) / 10;
  const cmStr = Number.isInteger(cm) ? String(cm) : cm.toFixed(1).replace(/\.0$/, "");
  const inStr = Number.isInteger(inches) ? String(inches) : inches.toFixed(1).replace(/\.0$/, "");
  return `~${cmStr} cm (${inStr} in)`;
}

/**
 * Standard adult anatomical reference averages (Gray's Anatomy, Moore's Clinically
 * Oriented Anatomy, Guyton & Hall) keyed by exact canonical base organ IDs (with
 * _l/_r laterality stripped). Small/irrelevant bones, ligaments, bursae, and tiny
 * sub-structures are intentionally excluded.
 */
const SIZE_TABLE: Record<string, SizeEntry> = {
  // Major Long & Axial Bones
  femur: { label: "Average length", maleCm: 48, femaleCm: 43.5, note: "Longest bone in the body" },
  tibia: { label: "Average length", maleCm: 39, femaleCm: 35.5 },
  fibula: { label: "Average length", maleCm: 38, femaleCm: 34.5 },
  humerus: { label: "Average length", maleCm: 33.5, femaleCm: 30 },
  ulna: { label: "Average length", maleCm: 26.5, femaleCm: 23.5 },
  radius: { label: "Average length", maleCm: 24.5, femaleCm: 22 },
  clavicle: { label: "Average length", maleCm: 15, femaleCm: 13.5 },
  scapula: { label: "Average height", maleCm: 16, femaleCm: 14.5 },
  body_of_sternum: { label: "Average body length", maleCm: 10, femaleCm: 8.5 },
  sacrum: { label: "Average length", maleCm: 11.5, femaleCm: 10.5 },
  patella: { label: "Average height", maleCm: 4.5, femaleCm: 4 },

  // Major Muscle & Nerve Lengths (classic textbook benchmarks)
  sartorius_muscle: { label: "Average length", maleCm: 55, femaleCm: 50, note: "Longest muscle in the body" },
  sciatic_nerve: { label: "Length to knee split", maleCm: 45, femaleCm: 41, note: "Thickest peripheral nerve" },
  corpus_callosum: { label: "Average length", maleCm: 10, femaleCm: 9.6 },

  // Respiratory System
  trachea: { label: "Average length", maleCm: 11.5, femaleCm: 10.5 },
  right_main_bronchus: { label: "Average length", maleCm: 2.5, femaleCm: 2.2, note: "Wider & more vertical than left" },
  left_main_bronchus: { label: "Average length", maleCm: 5, femaleCm: 4.5 },

  // Major Great Vessels
  ascending_aorta: { label: "Average length", maleCm: 5, femaleCm: 4.5 },
  thoracic_aorta: { label: "Average length", maleCm: 20, femaleCm: 18.5 },
  abdominal_aorta: { label: "Average length", maleCm: 13, femaleCm: 12 },
  superior_vena_cava: { label: "Average length", maleCm: 7, femaleCm: 6.5 },

  // Digestive Tract & Solid Organs
  oesophagus: { label: "Average length", maleCm: 25, femaleCm: 23 },
  stomach: { label: "Average length", maleCm: 25, femaleCm: 23.5, note: "Empty J-shaped axis" },
  duodenum: { label: "Average length", maleCm: 25, femaleCm: 24 },
  jejunum: { label: "Average length", maleCm: 250, femaleCm: 240, note: "Measured in vivo/relaxed" },
  ileum: { label: "Average length", maleCm: 350, femaleCm: 330, note: "Measured in vivo/relaxed" },
  vermiform_appendix: { label: "Average length", maleCm: 9, femaleCm: 8.5 },
  liver: { label: "Transverse width", maleCm: 22, femaleCm: 20, note: "Largest internal organ" },
  gallbladder: { label: "Average length", maleCm: 8.5, femaleCm: 8 },
  pancreas: { label: "Average length", maleCm: 15, femaleCm: 14 },
  spleen: { label: "Average length", maleCm: 12, femaleCm: 11 },

  // Urinary / Renal System
  kidney: { label: "Average length", maleCm: 11.5, femaleCm: 10.8 },
  fibrous_capsule_of_kidney: { label: "Kidney length", maleCm: 11.5, femaleCm: 10.8 },
  ureter: { label: "Average length", maleCm: 28, femaleCm: 26.5 },
  urethra: { label: "Average length", maleCm: 20, femaleCm: 4, note: "Major anatomical sex difference" },

  // Female Reproductive System (NIH HRA)
  body_of_uterus: { label: "Whole uterus length", femaleCm: 7.5, note: "Non-pregnant adult average" },
  cervix_of_uterus: { label: "Average length", femaleCm: 2.8 },
  ovary: { label: "Average length", femaleCm: 3.5 },
  ampulla_of_uterine_tube: { label: "Full tube length", femaleCm: 10, note: "Ampulla comprises ~half total length" },

  // Male Reproductive System
  testis: { label: "Average length", maleCm: 4.5 },
  prostate: { label: "Average height", maleCm: 3 },
  ductus_deferens: { label: "Average length", maleCm: 45 },
};

function normalizeBaseOrganId(organId: string): string {
  return organId
    .toLowerCase()
    .trim()
    .replace(/_(l|r)$/, "");
}

export function getAnatomicalSize(
  info: Pick<ResolvedOrganInfo, "organId" | "displayName" | "system">,
  sex: SexModel
): AnatomicalSize | null {
  const baseId = normalizeBaseOrganId(info.organId);
  const entry = SIZE_TABLE[baseId];
  if (!entry) return null;

  const cm = sex === "female" ? entry.femaleCm : entry.maleCm;
  if (cm === undefined) return null;

  return {
    label: entry.label,
    cm,
    inches: Math.round((cm / 2.54) * 10) / 10,
    formatted: formatCmAndIn(cm),
    note: entry.note,
  };
}
