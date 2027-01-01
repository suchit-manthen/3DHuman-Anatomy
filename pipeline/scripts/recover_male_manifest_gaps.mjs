#!/usr/bin/env node
/**
 * Recovers the 13 organs present in apps/web/public/models/male/manifest.json
 * that were missing from endocrine_male.glb, digestive_male.glb, and
 * respiratory_male.glb by copying them verbatim (same world coordinate frame,
 * normals, transforms, CC BY-SA 4.0 license) from upstream Z-Anatomy
 * visceral_male.glb.
 *
 * Usage:
 *   node pipeline/scripts/recover_male_manifest_gaps.mjs --visceral <path/to/visceral_male.glb>
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { NodeIO } = require("../node_modules/@gltf-transform/core");
const { KHRDracoMeshCompression } = require("../node_modules/@gltf-transform/extensions");
const { prune, draco, normals, copyToDocument } = require("../node_modules/@gltf-transform/functions");
const draco3d = require("../node_modules/draco3dgltf");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MALE_DIR = path.resolve(__dirname, "../../apps/web/public/models/male");

const vIdx = process.argv.indexOf("--visceral");
if (vIdx < 0 || !process.argv[vIdx + 1]) {
  console.error("Usage: node recover_male_manifest_gaps.mjs --visceral <path/to/visceral_male.glb>");
  process.exit(1);
}
const VISCERAL_PATH = path.resolve(process.argv[vIdx + 1]);

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });

const manifest = JSON.parse(fs.readFileSync(path.join(MALE_DIR, "manifest.json"), "utf8"));
const visceralDoc = await io.read(VISCERAL_PATH);

const TARGET_SYSTEMS = ["endocrine", "digestive", "respiratory"];

for (const sys of TARGET_SYSTEMS) {
  const glbPath = path.join(MALE_DIR, `${sys}_male.glb`);
  const doc = await io.read(glbPath);
  const scene = doc.getRoot().listScenes()[0] ?? doc.getRoot().getDefaultScene();
  const existingNames = new Set(
    doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName())
  );
  const expected = manifest.organs.filter((o) => o.system === sys);
  const missing = expected.filter((o) => !existingNames.has(o.node));

  if (missing.length === 0) {
    console.log(`[SKIP] ${sys}_male.glb: 0 missing manifest nodes`);
    continue;
  }

  const preBytes = fs.statSync(glbPath).size;
  const added = [];

  // Map target nodes from visceralDoc
  const nodesToCopy = [];
  for (const m of missing) {
    const srcNode = visceralDoc.getRoot().listNodes().find((n) => n.getName() === m.node && n.getMesh());
    if (!srcNode) {
      throw new Error(`Missing node "${m.node}" not found in visceral_male.glb`);
    }
    nodesToCopy.push(srcNode);
  }

  // Clone each node + its mesh/buffer/accessors into target doc cleanly
  const defaultBuf = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
  for (const srcNode of nodesToCopy) {
    const srcMesh = srcNode.getMesh();
    const newMesh = doc.createMesh(srcMesh.getName());
    for (const srcPrim of srcMesh.listPrimitives()) {
      const newPrim = doc.createPrimitive();
      newPrim.setMode(srcPrim.getMode());
      for (const sem of srcPrim.listSemantics()) {
        if (sem.startsWith("TEXCOORD_") || sem.startsWith("COLOR_") || sem === "TANGENT") continue;
        const srcAcc = srcPrim.getAttribute(sem);
        if (!srcAcc) continue;
        const arr = srcAcc.getArray();
        const newAcc = doc.createAccessor(srcAcc.getName())
          .setType(srcAcc.getType())
          .setArray(arr ? arr.slice() : arr)
          .setNormalized(srcAcc.getNormalized())
          .setBuffer(defaultBuf);
        newPrim.setAttribute(sem, newAcc);
      }
      const srcIdx = srcPrim.getIndices();
      if (srcIdx) {
        const idxArr = srcIdx.getArray();
        const newIdx = doc.createAccessor(srcIdx.getName())
          .setType(srcIdx.getType())
          .setArray(idxArr ? idxArr.slice() : idxArr)
          .setBuffer(defaultBuf);
        newPrim.setIndices(newIdx);
      }
      newMesh.addPrimitive(newPrim);
    }

    const newNode = doc.createNode(srcNode.getName())
      .setMesh(newMesh)
      .setTranslation(srcNode.getTranslation())
      .setRotation(srcNode.getRotation())
      .setScale(srcNode.getScale());
    const extras = srcNode.getExtras();
    if (extras && Object.keys(extras).length > 0) {
      newNode.setExtras(JSON.parse(JSON.stringify(extras)));
    }
    scene.addChild(newNode);
    added.push(srcNode.getName());
  }

  // Ensure every primitive has normals
  let missNrm = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      if (!p.getAttribute("NORMAL")) missNrm++;
    }
  }
  if (missNrm > 0) {
    await doc.transform(normals({ overwrite: false }));
  }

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

  await io.write(glbPath, doc);

  // Re-read verify: every existing node + every missing node present, 0 missing normals
  const verify = await io.read(glbPath);
  const verifyNodes = verify.getRoot().listNodes().filter((n) => n.getMesh());
  const verifyNames = new Set(verifyNodes.map((n) => n.getName()));
  for (const old of existingNames) {
    if (!verifyNames.has(old)) throw new Error(`Regression: lost existing node "${old}" in ${sys}_male.glb`);
  }
  for (const m of missing) {
    if (!verifyNames.has(m.node)) throw new Error(`Failed to add "${m.node}" in ${sys}_male.glb`);
  }
  let vTris = 0, vMissNrm = 0;
  for (const n of verifyNodes) {
    for (const p of n.getMesh().listPrimitives()) {
      const idx = p.getIndices();
      vTris += idx ? idx.getCount() / 3 : (p.getAttribute("POSITION")?.getCount() || 0) / 3;
      if (!p.getAttribute("NORMAL")) vMissNrm++;
    }
  }
  if (vMissNrm > 0) throw new Error(`Missing normals in ${sys}_male.glb after merge: ${vMissNrm}`);

  const postBytes = fs.statSync(glbPath).size;
  console.log(
    `[OK] ${sys}_male.glb: +${added.length} nodes (${existingNames.size} -> ${verifyNodes.length}), ` +
    `${(preBytes / 1024).toFixed(1)}KB -> ${(postBytes / 1024).toFixed(1)}KB, ` +
    `tris=${Math.round(vTris)}, missNrm=0 | Added: ${added.join(", ")}`
  );
}
