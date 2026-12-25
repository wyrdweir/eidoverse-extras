#!/usr/bin/env bun
/**
 * tools/build-moved.ts — Generate deterministic moved.json mapping legacy
 * `eidoverse/...` paths (from anima-video/prod-serving and 9acc152) to their
 * canonical `assets/...` or `extensions/...` paths in eidoverse-extras.
 *
 * Usage:
 *   bun tools/build-moved.ts          # write moved.json
 *   bun tools/build-moved.ts --check  # exit 1 if moved.json is stale
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CHECK = process.argv.includes("--check");
const OUT = join(ROOT, "moved.json");

const ASSET_EXT = /\.(glb|vrm|vrma|js|mjs|py|md|txt|png|jpe?g|webp|ogg|mp3|wav|m4a|ttf|otf|woff2?|json|hdr|exr|ktx2|bin|svg|mp4|webm)$/i;
const CORE_ASSET_EXT = /\.(glb|vrm|vrma|png|jpe?g|webp|ogg|mp3|wav|m4a|ttf|otf|woff2?|hdr|exr|ktx2|bin|svg|mp4|webm)$/i;
const SKIP_PREFIXES = ["eidoverse/bestiary/"];

function gitBlobSha(buf: Buffer): string {
  return createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
}

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith(".") || name === "manifest.json") continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else if (st.isFile()) out.push(relative(ROOT, full).replace(/\\/g, "/"));
  }
  return out;
}

function lsTree(ref: string): { sha: string; path: string }[] {
  const candidates = [ROOT, join(ROOT, "..", "eidoverse-video")];
  let raw = "";
  let found = false;
  for (const repo of candidates) {
    if (!existsSync(repo)) continue;
    try {
      execFileSync("git", ["-C", repo, "rev-parse", "--verify", "--quiet", ref], { stdio: "ignore" });
      raw = execFileSync("git", ["-C", repo, "ls-tree", "-r", ref], { maxBuffer: 256 * 1024 * 1024 }).toString();
      found = true;
      break;
    } catch { }
  }
  if (!found) throw new Error(`git ref "${ref}" not found in ${candidates.join(" or ")}`);
  const out: { sha: string; path: string }[] = [];
  for (const line of raw.split("\n")) {
    if (!line) continue;
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const meta = line.slice(0, tab).split(" ");
    const p = line.slice(tab + 1);
    if (!p.startsWith("eidoverse/")) continue;
    if (SKIP_PREFIXES.some((pre) => p.startsWith(pre))) continue;
    if (ASSET_EXT.test(p) || p.includes("/vendor/")) {
      out.push({ sha: meta[2], path: p });
    }
  }
  return out;
}

function pickCandidate(oldPath: string, candidates: string[]): string {
  const base = basename(oldPath);
  const sameBase = candidates.filter((c) => basename(c) === base);
  const pool = sameBase.length ? sameBase : candidates;
  return [...pool].sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
}

// 1. Index all files in assets/ and extensions/ by git blob SHA-1, legacy extension subpath, and basename.
const extrasFiles = [...walkFiles(join(ROOT, "assets")), ...walkFiles(join(ROOT, "extensions"))];
const bySha = new Map<string, string[]>();
const extByLegacy = new Map<string, string>();
const assetByBase = new Map<string, string[]>();
const jsonByBase = new Map<string, string[]>();

for (const rel of extrasFiles) {
  const buf = readFileSync(join(ROOT, rel));
  const sha = gitBlobSha(buf);
  let list = bySha.get(sha);
  if (!list) bySha.set(sha, (list = []));
  list.push(rel);
  const b = basename(rel);
  if (rel.startsWith("extensions/")) {
    const sub = rel.slice("extensions/".length);
    if (sub.startsWith("effects_tsl/vendor/")) {
      extByLegacy.set(`eidoverse/${sub.slice("effects_tsl/".length)}`, rel);
    } else if (sub.startsWith("effects_tsl/")) {
      extByLegacy.set(`eidoverse/${sub}`, rel);
    } else if (sub.startsWith("robotics/vendor/")) {
      extByLegacy.set(`eidoverse/${sub}`, rel);
    } else if (sub.startsWith("robotics/")) {
      extByLegacy.set(`eidoverse/${sub}`, rel);
      extByLegacy.set(`eidoverse/${b}`, rel);
    } else if (!sub.includes("/") || sub.split("/").length === 2) {
      if (!extByLegacy.has(`eidoverse/${b}`)) extByLegacy.set(`eidoverse/${b}`, rel);
    }
  }
  if (rel.startsWith("assets/")) {
    let al = assetByBase.get(b);
    if (!al) assetByBase.set(b, (al = []));
    al.push(rel);
  }
  if (rel.endsWith(".json")) {
    let jl = jsonByBase.get(b);
    if (!jl) jsonByBase.set(b, (jl = []));
    jl.push(rel);
  }
}

// 2. Read historical trees: prod-serving first (takes precedence on conflict), then 9acc152, then skye/main.
const REFS = ["anima-video/prod-serving", "9acc152", "skye/main"] as const;
const mapped = new Map<string, string>();
const unmappedByRef: Record<string, string[]> = {};
const refEntries = new Map<string, { sha: string; path: string }[]>();

for (const ref of REFS) {
  const entries = lsTree(ref);
  refEntries.set(ref, entries);
  const missed: string[] = [];
  for (const { sha, path: oldPath } of entries) {
    if (mapped.has(oldPath)) continue;
    const shaHits = bySha.get(sha);
    if (shaHits && shaHits.length > 0) {
      mapped.set(oldPath, pickCandidate(oldPath, shaHits));
      continue;
    }
    if (extByLegacy.has(oldPath)) {
      mapped.set(oldPath, extByLegacy.get(oldPath)!);
      continue;
    }
    const base = basename(oldPath);
    // Intentionally updated/rebaked assets (e.g. sitting_normal_chair.vrma, claude_suit.vrm)
    if (oldPath.startsWith("eidoverse/assets/")) {
      const aHits = assetByBase.get(base);
      if (aHits && aHits.length === 1) {
        mapped.set(oldPath, aHits[0]);
        continue;
      }
      if (oldPath === "eidoverse/assets/book_template/README.md") {
        mapped.set(oldPath, "assets/models/books/template/README.md");
        continue;
      }
    }
    if (oldPath.endsWith(".json")) {
      const jHits = jsonByBase.get(base);
      if (jHits && jHits.length === 1) {
        mapped.set(oldPath, jHits[0]);
        continue;
      }
    }
    missed.push(oldPath);
  }
  unmappedByRef[ref] = missed;
}

// 3. Validate: every mapped target exists on disk, and every core asset whose blob exists in -extras is mapped.
const errors: string[] = [];
for (const [oldPath, target] of mapped) {
  if (!existsSync(join(ROOT, target))) {
    errors.push(`mapped target missing on disk: ${oldPath} -> ${target}`);
  }
}
for (const [ref, entries] of refEntries) {
  for (const { sha, path: oldPath } of entries) {
    if (!CORE_ASSET_EXT.test(oldPath)) continue;
    if (bySha.has(sha) && !mapped.has(oldPath)) {
      errors.push(`unmapped core asset present in -extras (${ref}): ${oldPath}`);
    }
  }
}
if (errors.length) {
  for (const e of errors.slice(0, 20)) console.error(`ERROR: ${e}`);
  console.error(`Total validation errors: ${errors.length}`);
  process.exit(1);
}

// 4. Write deterministically sorted moved.json.
const sortedObj: Record<string, string> = {};
for (const k of [...mapped.keys()].sort()) sortedObj[k] = mapped.get(k)!;
const content = JSON.stringify(sortedObj, null, 2) + "\n";

if (CHECK) {
  const cur = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (cur !== content) {
    console.error("STALE: moved.json — run `bun tools/build-moved.ts`");
    process.exit(1);
  }
  console.log(`moved.json up to date (${mapped.size} entries)`);
} else {
  writeFileSync(OUT, content);
  console.log(`Wrote moved.json (${mapped.size} entries)`);
  for (const ref of REFS) {
    const entries = refEntries.get(ref)!;
    const missed = unmappedByRef[ref];
    const missedCore = missed.filter((p) => CORE_ASSET_EXT.test(p));
    console.log(`  ${ref}: ${entries.length} scanned, ${entries.length - missed.length} mapped, ${missed.length} unmapped (${missedCore.length} non-js/json)`);
    if (missedCore.length) console.log(`    unmapped core:`, missedCore.slice(0, 15));
  }
}
