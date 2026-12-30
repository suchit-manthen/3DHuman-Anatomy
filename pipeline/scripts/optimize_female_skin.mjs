import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { draco, simplify, weld } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const skinPath = path.join(rootDir, "apps/web/public/models/female/integumentary_female.glb");
const auditPath = path.join(rootDir, "apps/web/public/models/bounds_audit.json");

async function main() {
  await MeshoptSimplifier.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "draco3d.decoder": await draco3d.createDecoderModule(),
      "draco3d.encoder": await draco3d.createEncoderModule(),
    });

  const doc = await io.read(skinPath);
  const countVerts = () => {
    let verts = 0;
    let meshes = 0;
    for (const m of doc.getRoot().listMeshes()) {
      meshes++;
      for (const p of m.listPrimitives()) {
        verts += p.getAttribute("POSITION")?.getCount() || 0;
      }
    }
    return { meshes, verts };
  };

  const before = countVerts();
  const beforeBytes = fs.statSync(skinPath).size;
  console.log(`[optimize_female_skin] Before: ${before.meshes} meshes, ${before.verts.toLocaleString()} verts, ${(beforeBytes / 1024).toFixed(1)} KB`);

  if (before.verts <= 180000) {
    console.log("[optimize_female_skin] Already optimized (<= 180k verts). Skipping.");
    return;
  }

  await doc.transform(
    weld({ tolerance: 0.002 }),
    simplify({
      simplifier: MeshoptSimplifier,
      ratio: 0.12,
      error: 0.025,
      lockBorder: false,
    }),
    draco({ method: "edgebreaker" })
  );

  await io.write(skinPath, doc);
  const after = countVerts();
  const afterBytes = fs.statSync(skinPath).size;
  console.log(`[optimize_female_skin] After:  ${after.meshes} meshes, ${after.verts.toLocaleString()} verts, ${(afterBytes / 1024).toFixed(1)} KB`);

  if (fs.existsSync(auditPath)) {
    const audit = JSON.parse(fs.readFileSync(auditPath, "utf8"));
    if (audit.femaleSkin) {
      audit.femaleSkin.meshCount = after.meshes;
      audit.femaleSkin.vertCount = after.verts;
    }
    fs.writeFileSync(auditPath, JSON.stringify(audit, null, 2));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
