#!/usr/bin/env node
/**
 * CI budget validator for optimized anatomy GLB bundles.
 * Usage: node pipeline/optimize/audit_assets.mjs <optimizedDir>
 */
import fs from "node:fs";
import path from "node:path";

const BUDGET_DESKTOP_SINGLE_BYTES = 12 * 1024 * 1024;
const BUDGET_MOBILE_SINGLE_BYTES = 6 * 1024 * 1024;

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) {
  console.error("Usage: node audit_assets.mjs <optimizedDir>");
  process.exit(1);
}

const manifestPath = path.join(dir, "optimized_manifest.json");
const entries = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  : fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".glb"))
      .map((f) => ({ file: f, bytes: fs.statSync(path.join(dir, f)).size }));

let failed = false;
for (const entry of entries) {
  const isMobile = entry.file.includes("-mobile.");
  const limit = isMobile ? BUDGET_MOBILE_SINGLE_BYTES : BUDGET_DESKTOP_SINGLE_BYTES;
  const mb = (entry.bytes / (1024 * 1024)).toFixed(2);
  const status = entry.bytes <= limit ? "PASS" : "FAIL";
  console.log(`[${status}] ${entry.file} — ${mb} MB`);
  if (entry.bytes > limit) failed = true;
}

if (failed) {
  console.error("Asset budget check failed.");
  process.exit(1);
}
console.log(`[OK] All ${entries.length} bundles pass byte budgets.`);
