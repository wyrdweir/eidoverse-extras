#!/usr/bin/env bun
/** Verify every relative JS/TS import and new URL(...) in extensions/ and tools/ resolves on disk.
 *  Pre-existing legacy video-pipeline set/prop scripts under tools/video-pipeline/modules/{sets,props,graphics,xr}/
 *  that still use old eidoverse-video paths are listed in KNOWN_LEGACY so new breakages fail immediately.
 *    bun tools/check-imports.ts */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const LEGACY_PREFIXES = [
  "tools/video-pipeline/modules/sets/",
  "tools/video-pipeline/modules/props/",
  "tools/video-pipeline/modules/graphics/",
  "tools/video-pipeline/modules/xr/",
  "tools/video-pipeline/modules/examples/",
];

const files = new Set<string>();
const walk = (dir: string, pre: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === ".git" || e.name === "node_modules") continue;
    const p = join(dir, e.name), rel = pre ? `${pre}/${e.name}` : e.name;
    if (e.isDirectory()) walk(p, rel);
    else files.add(rel);
  }
};
walk(ROOT, "");

let checked = 0, legacySkipped = 0;
const broken: string[] = [];

for (const f of [...files].sort()) {
  if (!/\.(m?js|ts)$/.test(f) || !/^(extensions|tools)\//.test(f)) continue;
  const src = readFileSync(join(ROOT, f), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
  for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"`](\.{1,2}\/[^'"`$]+)['"`]|new URL\(\s*['"`](\.{1,2}\/[^'"`$]+)['"`]/g)) {
    const raw = (m[1] ?? m[2]).split(/[?#]/)[0];
    if (!raw || raw.endsWith("/") && existsSync(join(ROOT, posix.normalize(posix.join(posix.dirname(f), raw))))) {
      checked++; continue;
    }
    checked++;
    const target = posix.normalize(posix.join(posix.dirname(f), raw));
    if (files.has(target) || existsSync(join(ROOT, target))) continue;
    if (LEGACY_PREFIXES.some((pre) => f.startsWith(pre))) { legacySkipped++; continue; }
    broken.push(`${f} -> ${raw} (resolved ${target})`);
  }
}

if (broken.length) {
  console.error(`FAIL: ${broken.length} broken relative import(s) across ${checked} checked (${legacySkipped} legacy video-pipeline skipped):`);
  for (const b of broken) console.error("  " + b);
  process.exit(1);
}
console.log(`OK: ${checked} relative imports verified, 0 broken (${legacySkipped} pre-existing legacy video-pipeline skipped)`);
