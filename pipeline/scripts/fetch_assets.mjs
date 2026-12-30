#!/usr/bin/env node
/**
 * Fetches verified, license-separated Male (Z-Anatomy CC BY-SA 4.0) and
 * Female (NIH HRA CC BY 4.0) Draco-compressed GLB bundles + manifests +
 * upstream LICENSE/NOTICE, copies self-hosted Draco WASM decoders from
 * Three.js, and prints canonical bounding-box diagnostics.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const SOURCES = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../sources.manifest.json"), "utf8"));
const MODELS_DIR = path.join(ROOT, "apps/web/public/models");
const DECODERS_DEST = path.join(ROOT, "apps/web/public/decoders/draco");
const THREE_DRACO_SRC = path.join(ROOT, "apps/web/node_modules/three/examples/jsm/libs/draco/gltf");

async function downloadFile(url, destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return { skipped: true, bytes: fs.statSync(destPath).size };
  }
  const res = await fetch(url, { headers: { "User-Agent": "CorpusAtlas/2.0" } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return { skipped: false, bytes: buf.byteLength };
}

async function copyDracoDecoders() {
  fs.mkdirSync(DECODERS_DEST, { recursive: true });
  for (const name of ["draco_decoder.wasm", "draco_decoder.js", "draco_wasm_wrapper.js"]) {
    const src = path.join(THREE_DRACO_SRC, name);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing Three.js Draco decoder at ${src}`);
    }
    fs.copyFileSync(src, path.join(DECODERS_DEST, name));
  }
  console.log(`[OK] Copied self-hosted Draco decoders to ${path.relative(ROOT, DECODERS_DEST)}`);
}

async function inspectBounds(io, relPath) {
  const doc = await io.read(path.join(MODELS_DIR, relPath));
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let meshCount = 0;
  let vertCount = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    meshCount++;
    const mat = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute("POSITION");
      if (!pos) continue;
      vertCount += pos.getCount();
      const arr = pos.getArray();
      for (let i = 0; i < arr.length; i += 3) {
        const x = arr[i], y = arr[i + 1], z = arr[i + 2];
        const wx = mat[0] * x + mat[4] * y + mat[8] * z + mat[12];
        const wy = mat[1] * x + mat[5] * y + mat[9] * z + mat[13];
        const wz = mat[2] * x + mat[6] * y + mat[10] * z + mat[14];
        if (wx < min[0]) min[0] = wx;
        if (wy < min[1]) min[1] = wy;
        if (wz < min[2]) min[2] = wz;
        if (wx > max[0]) max[0] = wx;
        if (wy > max[1]) max[1] = wy;
        if (wz > max[2]) max[2] = wz;
      }
    }
  }
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  return {
    file: relPath,
    meshCount,
    vertCount,
    min: min.map((n) => Number(n.toFixed(4))),
    max: max.map((n) => Number(n.toFixed(4))),
    size: size.map((n) => Number(n.toFixed(4))),
    center: center.map((n) => Number(n.toFixed(4))),
  };
}

async function main() {
  const jobs = [
    ...SOURCES.notices,
    SOURCES.male.manifest,
    ...SOURCES.male.bundles,
    SOURCES.female.manifest,
    ...SOURCES.female.bundles,
  ];

  // Download concurrently in batches of 4
  const concurrency = 4;
  let idx = 0;
  let totalBytes = 0;
  async function worker() {
    while (idx < jobs.length) {
      const job = jobs[idx++];
      const url = `${SOURCES.baseUrl}/${job.remote}`;
      const dest = path.join(MODELS_DIR, job.dest);
      const { skipped, bytes } = await downloadFile(url, dest);
      totalBytes += bytes;
      const mb = (bytes / (1024 * 1024)).toFixed(2);
      console.log(`[${skipped ? "CACHED" : "FETCHED"}] ${job.dest} (${mb} MB)`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(`[OK] Total model assets ready: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);

  await copyDracoDecoders();

  // Inspect bounding boxes of male and female skeletal references
  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({ "draco3d.decoder": await draco3d.createDecoderModule() });

  const maleBounds = await inspectBounds(io, "male/skeletal_male.glb");
  const femaleBounds = await inspectBounds(io, "female/skeletal_female.glb");
  const femaleSkinBounds = await inspectBounds(io, "female/integumentary_female.glb");
  console.log("[BOUNDS male/skeletal_male.glb]", JSON.stringify(maleBounds));
  console.log("[BOUNDS female/skeletal_female.glb]", JSON.stringify(femaleBounds));
  console.log("[BOUNDS female/integumentary_female.glb]", JSON.stringify(femaleSkinBounds));

  fs.writeFileSync(
    path.join(MODELS_DIR, "bounds_audit.json"),
    JSON.stringify({ male: maleBounds, female: femaleBounds, femaleSkin: femaleSkinBounds }, null, 2)
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
