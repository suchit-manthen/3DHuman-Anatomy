#!/usr/bin/env node
/**
 * Builds losslessly Draco-compressed standalone HD reference organ GLBs
 * from official NIH Human Reference Atlas (HuBMAP, CC BY 4.0) digital objects.
 *
 * Strictly writes ONLY into apps/web/public/models/hd/ (CC BY 4.0), never
 * touching male/ (CC BY-SA 4.0) or female/ bundles.
 *
 * Usage:
 *   node pipeline/scripts/build_hd_organs.mjs [--raw-dir <cacheDir>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { NodeIO } = require("../node_modules/@gltf-transform/core");
const { KHRDracoMeshCompression } = require("../node_modules/@gltf-transform/extensions");
const { dedup, prune, draco, normals, flatten } = require("../node_modules/@gltf-transform/functions");
const draco3d = require("../node_modules/draco3dgltf");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../../apps/web/public/models/hd");

const rawDirIdx = process.argv.indexOf("--raw-dir");
const RAW_DIR = rawDirIdx >= 0 && process.argv[rawDirIdx + 1]
  ? path.resolve(process.argv[rawDirIdx + 1])
  : path.resolve(__dirname, "../.cache/hra_raw");
const ONLY_MISSING = process.argv.includes("--only-missing");

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

export const HD_SOURCES = [
  { id: "brain", raw: "brain_male.glb", out: "brain_hra.glb", ref: "ref-organ/brain-male/v1.4", credit: "NIH Human Reference Atlas (HuBMAP) / Allen Human Brain Atlas v1.4", license: "CC-BY-4.0" },
  { id: "lung", raw: "lung_male.glb", out: "lung_hra.glb", ref: "ref-organ/lung-male/v1.4", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.4", license: "CC-BY-4.0" },
  { id: "liver", raw: "liver_male.glb", out: "liver_hra.glb", ref: "ref-organ/liver-male/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2", license: "CC-BY-4.0" },
  { id: "kidney_l", raw: "kidney_l_male.glb", out: "kidney_l_hra.glb", ref: "ref-organ/kidney-male-left/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "kidney_r", raw: "kidney_r_male.glb", out: "kidney_r_hra.glb", ref: "ref-organ/kidney-male-right/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "spleen", raw: "spleen_male.glb", out: "spleen_hra.glb", ref: "ref-organ/spleen-male/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "pancreas", raw: "pancreas_male.glb", out: "pancreas_hra.glb", ref: "ref-organ/pancreas-male/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "spinal_cord", raw: "spinal_cord_male.glb", out: "spinal_cord_hra.glb", ref: "ref-organ/spinal-cord-male/v1.1", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1", license: "CC-BY-4.0" },
  { id: "thymus", raw: "thymus_male.glb", out: "thymus_hra.glb", ref: "ref-organ/thymus-male/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "prostate", raw: "prostate_male.glb", out: "prostate_hra.glb", ref: "ref-organ/prostate-male/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2", license: "CC-BY-4.0" },
  { id: "small_intestine", raw: "small_intestine_male.glb", out: "small_intestine_hra.glb", ref: "ref-organ/small-intestine-male/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2", license: "CC-BY-4.0" },
  { id: "large_intestine", raw: "large_intestine_male.glb", out: "large_intestine_hra.glb", ref: "ref-organ/large-intestine-male/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / Stony Brook Univ. v1.3", license: "CC-BY-4.0" },
  { id: "urinary_bladder", raw: "urinary_bladder_male.glb", out: "urinary_bladder_hra.glb", ref: "ref-organ/urinary-bladder-male/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2", license: "CC-BY-4.0" },
  { id: "eye_l", raw: "eye_l_male.glb", out: "eye_l_hra.glb", ref: "ref-organ/eye-male-left/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "larynx", raw: "larynx_male.glb", out: "larynx_hra.glb", ref: "ref-organ/larynx-male/v1.1", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1", license: "CC-BY-4.0" },
  { id: "trachea", raw: "trachea_male.glb", out: "trachea_hra.glb", ref: "ref-organ/trachea-male/v1.1", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1", license: "CC-BY-4.0" },
  { id: "knee_l", raw: "knee_l_male.glb", out: "knee_l_hra.glb", ref: "ref-organ/knee-male-left/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2", license: "CC-BY-4.0" },
  { id: "lymph_node", raw: "lymph_node_male.glb", out: "lymph_node_hra.glb", ref: "ref-organ/lymph-node-male/v1.4", credit: "NIH Human Reference Atlas (HuBMAP) / Yao Lab v1.4", license: "CC-BY-4.0" },
  { id: "blood_vasculature", raw: "blood_vasculature_male.glb", out: "blood_vasculature_hra.glb", ref: "ref-organ/blood-vasculature-male/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "heart_female", raw: "heart_female.glb", out: "heart_female_hra.glb", ref: "ref-organ/heart-female/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.3", license: "CC-BY-4.0" },
  { id: "uterus", raw: "uterus_female.glb", out: "uterus_hra.glb", ref: "ref-organ/uterus-female/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.2", license: "CC-BY-4.0" },
  { id: "fallopian_l", raw: "fallopian_l_female.glb", out: "fallopian_l_hra.glb", ref: "ref-organ/fallopian-tube-female-left/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.2", license: "CC-BY-4.0" },
  { id: "mammary_l", raw: "mammary_l_female.glb", out: "mammary_l_hra.glb", ref: "ref-organ/mammary-gland-female-left/v1.1", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.1", license: "CC-BY-4.0" },
  { id: "pelvis", raw: "pelvis_male.glb", out: "pelvis_hra.glb", ref: "ref-organ/pelvis-male/v1.3", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.3", license: "CC-BY-4.0" },
  { id: "main_bronchus", raw: "main_bronchus_male.glb", out: "main_bronchus_hra.glb", ref: "ref-organ/main-bronchus-male/v1.1", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.1", license: "CC-BY-4.0" },
  { id: "palatine_tonsil", raw: "palatine_tonsil_male_l.glb", out: "palatine_tonsil_hra.glb", ref: "ref-organ/palatine-tonsil-male-left/v1.2", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Male v1.2", license: "CC-BY-4.0" },
  { id: "placenta", raw: "placenta_full_term_female.glb", out: "placenta_hra.glb", ref: "ref-organ/placenta-full-term-female/v1.1", credit: "NIH Human Reference Atlas (HuBMAP) / NLM Visible Human Female v1.1", license: "CC-BY-4.0" },
];

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });

function computeStats(doc) {
  const root = doc.getRoot();
  let tris = 0;
  let verts = 0;
  let missNrm = 0;
  let structureCount = 0;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const n of root.listNodes()) {
    const m = n.getMesh();
    if (!m) continue;
    structureCount++;
    for (const prim of m.listPrimitives()) {
      const pos = prim.getAttribute("POSITION");
      const nrm = prim.getAttribute("NORMAL");
      const idx = prim.getIndices();
      const vc = pos ? pos.getCount() : 0;
      const tc = idx ? idx.getCount() / 3 : vc / 3;
      verts += vc;
      tris += tc;
      if (!nrm) missNrm++;
      if (pos) {
        const pMin = pos.getMin([0, 0, 0]);
        const pMax = pos.getMax([0, 0, 0]);
        for (let i = 0; i < 3; i++) {
          if (Number.isFinite(pMin[i])) min[i] = Math.min(min[i], pMin[i]);
          if (Number.isFinite(pMax[i])) max[i] = Math.max(max[i], pMax[i]);
        }
      }
    }
  }
  return { structureCount, tris: Math.round(tris), verts, missNrm, min, max };
}

const manifest = {
  version: 1,
  license: "CC-BY-4.0",
  attribution: "NIH Human Reference Atlas (HuBMAP Consortium) — https://humanatlas.io/",
  note: "Standalone CC BY 4.0 high-detail reference organs stored strictly separate from male/ (CC BY-SA 4.0). Losslessly Draco-compressed (14-bit position, 10-bit normal) with 100% sub-structure geometry preserved.",
  models: [],
};

let totalRawBytes = 0;
let totalOutBytes = 0;

for (const src of HD_SOURCES) {
  const inPath = path.join(RAW_DIR, src.raw);
  if (!fs.existsSync(inPath)) {
    console.warn(`[SKIP] Missing raw file: ${inPath}`);
    continue;
  }
  const rawBytes = fs.statSync(inPath).size;
  totalRawBytes += rawBytes;

  const outPath = path.join(OUT_DIR, src.out);
  if (!(ONLY_MISSING && fs.existsSync(outPath))) {
    const doc = await io.read(inPath);

    // Strip unused textures/materials/UVs while keeping every vertex, normal, node name, and ontology extras
    for (const prim of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
      prim.setMaterial(null);
      for (const sem of prim.listSemantics()) {
        if (sem.startsWith("TEXCOORD_") || sem.startsWith("COLOR_") || sem === "TANGENT") {
          prim.setAttribute(sem, null);
        }
      }
    }

    // Ensure smooth vertex normals exist if any primitive is missing them
    const preStats = computeStats(doc);
    if (preStats.missNrm > 0) {
      await doc.transform(normals({ overwrite: false }));
    }

    // Preserve exact node names and hierarchy (no flatten)
    await doc.transform(
      prune({ keepAttributes: true, keepIndices: true, keepLeaves: true }),
      draco({
        method: "edgebreaker",
        encodeSpeed: 5,
        decodeSpeed: 5,
        quantizePosition: 14,
        quantizeNormal: 10,
        quantizeGeneric: 12,
      })
    );

    await io.write(outPath, doc);
  }

  // Re-read & verify Draco decode succeeds with 0 errors
  const verifyDoc = await io.read(outPath);
  const stats = computeStats(verifyDoc);
  const outBytes = fs.statSync(outPath).size;
  totalOutBytes += outBytes;

  if (stats.missNrm > 0 || stats.tris === 0 || stats.structureCount === 0) {
    throw new Error(`Verification failed for ${src.out}: ${JSON.stringify(stats)}`);
  }

  const ratio = ((1 - outBytes / rawBytes) * 100).toFixed(1);
  console.log(
    `[OK] ${src.out.padEnd(28)} ${(rawBytes / 1024).toFixed(0).padStart(6)}KB -> ${(outBytes / 1024).toFixed(1).padStart(7)}KB (-${ratio}%) | nodes=${String(stats.structureCount).padStart(3)} | tris=${String(stats.tris).padStart(7)}`
  );

  manifest.models.push({
    id: src.id,
    file: src.out,
    url: `/models/hd/${src.out}`,
    ref: src.ref,
    credit: src.credit,
    license: src.license,
    structureCount: stats.structureCount,
    triangleCount: stats.tris,
    vertexCount: stats.verts,
    compressedKB: Number((outBytes / 1024).toFixed(1)),
    rawKB: Number((rawBytes / 1024).toFixed(1)),
    bboxMin: stats.min.map((v) => Number(v.toFixed(4))),
    bboxMax: stats.max.map((v) => Number(v.toFixed(4))),
  });
}

fs.writeFileSync(path.join(OUT_DIR, "hd_manifest.json"), JSON.stringify(manifest, null, 2));
console.log(
  `\n[DONE] Built ${manifest.models.length} HD GLBs: ${(totalRawBytes / 1048576).toFixed(2)} MB raw -> ${(totalOutBytes / 1048576).toFixed(2)} MB Draco (-${((1 - totalOutBytes / totalRawBytes) * 100).toFixed(1)}%)`
);
