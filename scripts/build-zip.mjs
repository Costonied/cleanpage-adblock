import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateExtension } from "./validate-extension.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const EXT_DIR = path.join(ROOT, "extension");
const DIST_DIR = path.join(ROOT, "dist");

const validation = validateExtension();
if (!validation.ok) {
  console.error("Refusing to build ZIP: validation failed.");
  for (const err of validation.errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

fs.mkdirSync(DIST_DIR, { recursive: true });
const zipName = `cleanpage-adblock-v${validation.stats.version}.zip`;
const zipPath = path.join(DIST_DIR, zipName);

if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

execFileSync(
  "zip",
  ["-r", "-X", zipPath, ".", "-x", "*.DS_Store", "*__MACOSX*", "_metadata/*", "_metadata"],
  { cwd: EXT_DIR, stdio: "inherit" }
);

const stat = fs.statSync(zipPath);
console.log(
  `\nBuilt Chrome Web Store package: ${zipPath} (${(stat.size / 1024).toFixed(1)} KB)`
);
