#!/usr/bin/env node
/**
 * Optimizes exported GLB bundles with @gltf-transform/cli using Meshopt
 * (smaller decoder + faster mobile decode than Draco) and content hashes.
 *
 * Prerequisites: npm install -g @gltf-transform/cli
 * Usage: node pipeline/optimize/optimize_glb.mjs <inputDir> <outputDir>
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [inputDir, outputDir] = process.argv.slice(2);
if (!inputDir || !outputDir) {
  console.error("Usage: node optimize_glb.mjs <inputDir> <outputDir>");
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });
const files = fs.readdirSync(inputDir).filter((f) => f.endsWith(".glb"));

const manifest = [];
for (const file of files) {
  const src = path.join(inputDir, file);
  const tmpOut = path.join(outputDir, `tmp-${file}`);
  execFileSync("gltf-transform", ["optimize", src, tmpOut, "--compress", "meshopt", "--texture-compress", "ktx2"], {
    stdio: "inherit",
  });
  const buf = fs.readFileSync(tmpOut);
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const shortHash = sha256.slice(0, 8);
  const base = file.replace(/\.glb$/, "");
  const finalName = `${base}.${shortHash}.glb`;
  fs.renameSync(tmpOut, path.join(outputDir, finalName));
  manifest.push({ file: finalName, sha256, bytes: buf.byteLength });
}

fs.writeFileSync(path.join(outputDir, "optimized_manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`[OK] Optimized ${manifest.length} GLB bundles into ${outputDir}`);
