#!/usr/bin/env node
/**
 * Generates apps/api/anatomy/seed_catalog.json combining our curated rich clinical
 * entries with all 3,700+ real anatomical structures from male/manifest.json
 * (CC BY-SA 4.0) and female/manifest_female.json (CC BY 4.0).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const MODELS_DIR = path.join(ROOT, "apps/web/public/models");

const SYSTEM_MAP_FROM_ASSET = {
  skeletal: "skeletal",
  articular: "skeletal",
  muscular: "muscular",
  cardiovascular: "circulatory",
  nervous: "nervous",
  respiratory: "respiratory",
  digestive: "digestive",
  renal: "urinary",
  reproductive: "reproductive",
  endocrine: "endocrine",
  lymphatic: "lymphatic",
  integumentary: "integumentary",
  regional: "integumentary",
};

const DEPTH_BY_SYSTEM = {
  skeletal: 14,
  nervous: 24,
  circulatory: 32,
  endocrine: 38,
  lymphatic: 42,
  urinary: 48,
  reproductive: 52,
  digestive: 58,
  respiratory: 64,
  muscular: 80,
  integumentary: 100,
};

function cleanSlug(id) {
  return String(id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 75);
}

function stripLaterality(name) {
  return name.replace(/\s*\((left|right)\)\s*$/i, "").trim();
}

function inferLaterality(organId, nameEn) {
  if (/_l$/i.test(organId) || /\(left\)/i.test(nameEn)) return "left";
  if (/_r$/i.test(organId) || /\(right\)/i.test(nameEn)) return "right";
  return "midline";
}

function inferClassification(sys, name, pathArr) {
  const leaf = pathArr?.[pathArr.length - 1];
  if (leaf) return leaf;
  if (sys === "skeletal") return "Bone / Articular structure";
  if (sys === "muscular") return /tendon|aponeurosis/i.test(name) ? "Tendon / Aponeurosis" : "Skeletal muscle";
  if (sys === "circulatory") return /vein|vena|venous/i.test(name) ? "Vein" : /arter|aort/i.test(name) ? "Artery" : "Cardiovascular structure";
  if (sys === "nervous") return /nerve|plexus|ganglion/i.test(name) ? "Peripheral nerve" : "Central nervous structure";
  return `${sys[0].toUpperCase()}${sys.slice(1)} structure`;
}

async function main() {
  const maleManifest = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, "male/manifest.json"), "utf8"));
  const femaleManifest = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, "female/manifest_female.json"), "utf8"));

  // Load curated clinical notes & quizzes from existing frontend catalog
  const { STRUCTURE_CONCEPTS, QUIZ_BANK } = await import("../../apps/web/src/data/concepts.ts");

  const conceptsBySlug = new Map();
  for (const curated of STRUCTURE_CONCEPTS) {
    conceptsBySlug.set(curated.slug, { ...curated });
  }

  const instances = [];

  const ingestAtlas = (manifest, sexSpec, license) => {
    for (const org of manifest.organs) {
      const mappedSys = SYSTEM_MAP_FROM_ASSET[org.system] ?? "skeletal";
      const baseName = stripLaterality(org.name_en || org.organ_id);
      const conceptSlug = cleanSlug(baseName) || cleanSlug(org.organ_id);
      const latin = (org.ta2_latin || "").replace(/^\(|\)$/g, "").trim();
      const groupPath = Array.isArray(org.path) ? org.path.join(" › ") : "";

      if (!conceptsBySlug.has(conceptSlug)) {
        conceptsBySlug.set(conceptSlug, {
          slug: conceptSlug,
          canonicalName: baseName,
          latinName: latin,
          primarySystem: mappedSys,
          regions: [],
          classification: inferClassification(mappedSys, baseName, org.path),
          difficultyTier: org.path?.length > 2 ? 3 : 2,
          layerDepthRank: DEPTH_BY_SYSTEM[mappedSys] ?? 50,
          synonyms: latin ? [latin] : [],
          location: groupPath ? `Anatomical group: ${groupPath} (${mappedSys} system).` : `Part of the ${mappedSys} system.`,
          description: `${baseName}${latin ? ` (${latin})` : ""} — segmented 3D anatomical structure from ${manifest.credit}.`,
          function: `Structural and physiological component within ${groupPath || `the ${mappedSys} system`}.`,
          clinicalNotes: "Use Layer Depth, Isolate, and Cross-Section controls to examine spatial relations with adjacent vessels, nerves, and bones.",
          relations: [],
          fmaId: null,
          uberonId: null,
          contentLicense: license,
          reviewStatus: "seed_reference",
        });
      }

      instances.push({
        instanceKey: `${sexSpec}_${org.organ_id}`,
        conceptSlug,
        displayName: org.name_en || baseName,
        laterality: inferLaterality(org.organ_id, org.name_en || ""),
        sexSpecificity: sexSpec,
        provenanceType: sexSpec === "female" ? "cadaveric_female" : "cadaveric_male",
        sourceDataset: manifest.credit,
        meshFile: org.mesh_file,
        nodeName: org.node,
        systemBundle: org.system,
      });
    }
  };

  ingestAtlas(maleManifest, "male", "CC-BY-SA-4.0");
  ingestAtlas(femaleManifest, "female", "CC-BY-4.0");

  const outPath = path.join(ROOT, "apps/api/anatomy/seed_catalog.json");
  const payload = {
    generatedAt: new Date().toISOString(),
    maleOrganCount: maleManifest.organs.length,
    femaleOrganCount: femaleManifest.organs.length,
    concepts: Array.from(conceptsBySlug.values()),
    instances,
    quizzes: QUIZ_BANK,
  };
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));
  console.log(
    `[OK] Wrote ${payload.concepts.length} concepts, ${payload.instances.length} instances, ${payload.quizzes.length} quizzes -> ${path.relative(ROOT, outPath)}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
