import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = path.resolve(__dirname, "../../apps/web/public/models");

async function createIO() {
  return new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      "draco3d.decoder": await draco3d.createDecoderModule(),
    });
}

test("license and notice files are preserved alongside downloaded models", () => {
  assert.equal(fs.existsSync(path.join(MODELS_DIR, "LICENSE")), true, "models/LICENSE must exist");
  assert.equal(fs.existsSync(path.join(MODELS_DIR, "NOTICE")), true, "models/NOTICE must exist");
  assert.equal(fs.existsSync(path.join(MODELS_DIR, "male/manifest.json")), true, "male/manifest.json must exist");
  assert.equal(fs.existsSync(path.join(MODELS_DIR, "female/manifest_female.json")), true, "female/manifest_female.json must exist");
});

test("male skeletal_male.glb contains >=120 real anatomical bone meshes and >=60k vertices", async () => {
  const file = path.join(MODELS_DIR, "male/skeletal_male.glb");
  assert.equal(fs.existsSync(file), true, "male/skeletal_male.glb must exist");
  const io = await createIO();
  const doc = await io.read(file);
  const meshes = doc.getRoot().listMeshes();
  assert.ok(meshes.length >= 120, `Expected >=120 real bone meshes, got ${meshes.length}`);
  let totalVerts = 0;
  for (const m of meshes) {
    for (const prim of m.listPrimitives()) {
      const pos = prim.getAttribute("POSITION");
      if (pos) totalVerts += pos.getCount();
    }
  }
  assert.ok(totalVerts >= 60000, `Expected >=60,000 real skeletal vertices, got ${totalVerts}`);
});

test("male & female GLB bundles are kept strictly separate and non-empty", () => {
  const manifestMale = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, "male/manifest.json"), "utf8"));
  const manifestFemale = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, "female/manifest_female.json"), "utf8"));
  assert.equal(manifestMale.license, "CC-BY-SA-4.0");
  assert.equal(manifestFemale.license, "CC-BY-4.0");
  assert.ok(manifestMale.organs.length >= 3000, `Expected >=3000 male organs, got ${manifestMale.organs.length}`);
  assert.ok(manifestFemale.organs.length >= 200, `Expected >=200 female organs, got ${manifestFemale.organs.length}`);
  for (const sys of manifestMale.systems) {
    const p = path.join(MODELS_DIR, `male/${sys.system}_male.glb`);
    assert.equal(fs.existsSync(p), true, `Missing ${p}`);
    assert.ok(fs.statSync(p).size > 10000, `Unexpected tiny GLB: ${p}`);
  }
  for (const sys of manifestFemale.systems) {
    const p = path.join(MODELS_DIR, `female/${sys.system}_female.glb`);
    assert.equal(fs.existsSync(p), true, `Missing ${p}`);
    assert.ok(fs.statSync(p).size > 10000, `Unexpected tiny GLB: ${p}`);
  }
});

test("unified seed_catalog.json and decoder WASM files are generated", () => {
  const seedPath = path.resolve(__dirname, "../../apps/api/anatomy/seed_catalog.json");
  assert.equal(fs.existsSync(seedPath), true, "seed_catalog.json must exist");
  const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  assert.ok(seed.concepts.length >= 1800, `Expected >=1800 indexed anatomy concepts, got ${seed.concepts.length}`);
  assert.ok(seed.instances.length >= 3500, `Expected >=3500 physical 3D instances, got ${seed.instances.length}`);
  const dracoWasm = path.resolve(__dirname, "../../apps/web/public/decoders/draco/draco_decoder.wasm");
  assert.equal(fs.existsSync(dracoWasm), true, "Self-hosted draco_decoder.wasm must exist");
});
