#!/usr/bin/env bun
/**
 * tools/build-manifest.ts — Generate deterministic per-domain manifests and a lightweight root index.
 *
 * Usage:
 *   bun tools/build-manifest.ts          # write manifests
 *   bun tools/build-manifest.ts --check  # exit 1 if any manifest is stale
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, extname } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CHECK = process.argv.includes("--check");

const ASSET_DOMAINS = [
  { id: "animations", dir: "assets/animations", description: "VRMA humanoid locomotion, sitting, gesture, and emote clips" },
  { id: "audio",      dir: "assets/audio",      description: "Sound effects and ambience (ambient/, books/, weather/)" },
  { id: "avatars",    dir: "assets/avatars",    description: "VRM avatars and preview thumbnails" },
  { id: "fonts",      dir: "assets/fonts",      description: "TrueType fonts and OFL license texts" },
  { id: "models",     dir: "assets/models",     description: "Standalone 3D GLB props, vehicles, rooms, creatures, and kits grouped by theme" },
  { id: "sets",       dir: "assets/sets",       description: "Multi-part scene assemblies and layout JSONs (corner, funeral, ocean)" },
  { id: "textures",   dir: "assets/textures",   description: "Shared 2D textures and environment maps (foliage/, particles/, sky/)" },
] as const;

type Entry = { path: string; bytes: number; ext: string; category?: string };

function walk(base: string, relBase: string): Entry[] {
  const out: Entry[] = [];
  if (!existsSync(base)) return out;
  const visit = (dir: string) => {
    const names = readdirSync(dir).sort();
    for (const name of names) {
      if (name === "manifest.json" || name.startsWith(".")) continue;
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        visit(full);
      } else if (st.isFile()) {
        const rel = relative(relBase, full).replace(/\\/g, "/");
        const parts = rel.split("/");
        const entry: Entry = { path: rel, bytes: st.size, ext: extname(name).toLowerCase() };
        if (parts.length > 1) entry.category = parts[0];
        out.push(entry);
      }
    }
  };
  visit(base);
  return out;
}

const planned = new Map<string, string>();
const domainIndex: Record<string, { manifest: string; count: number; bytes: number; description: string }> = {};

for (const d of ASSET_DOMAINS) {
  const abs = join(ROOT, d.dir);
  const files = walk(abs, abs);
  const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
  const categories = [...new Set(files.map((f) => f.category).filter(Boolean))].sort() as string[];
  const doc = {
    schema: 2,
    domain: d.id,
    root: d.dir,
    description: d.description,
    count: files.length,
    bytes: totalBytes,
    ...(categories.length ? { categories } : {}),
    files,
  };
  const relManifest = `${d.dir}/manifest.json`;
  planned.set(relManifest, JSON.stringify(doc, null, 2) + "\n");
  domainIndex[d.id] = { manifest: relManifest, count: files.length, bytes: totalBytes, description: d.description };
}

// Runtime JS extensions manifest
const listExt = (subdir: string, exts = /\.(js|mjs|py)$/i) =>
  walk(join(ROOT, "extensions", subdir), join(ROOT, "extensions"))
    .filter((f) => exts.test(f.path))
    .map((f) => f.path);

const extManifest = {
  schema: 2,
  domain: "extensions",
  root: "extensions",
  description: "Runtime world extensions (books, effects_tsl, robotics, scene, sims, sky, terrain, vegetation, weather) consumed by eidoverse-worlds",
  packages: {
    books: {
      entry: "books/book.js",
      core: "books/book_core.js",
      tools: ["books/book_pdf.py", "books/book_sounds.py"],
      checks: ["books/book_test.mjs"],
      assets: ["../assets/models/books", "../assets/audio/books"],
    },
    effects_tsl: {
      modules: listExt("effects_tsl", /\.js$/i),
    },
    robotics: {
      entry: "robotics/robotics_kit.js",
      modules: listExt("robotics", /\.js$/i).filter((p) => p !== "robotics/robotics_kit.js"),
      assets: ["../assets/models/robotics"],
    },
    scene: {
      modules: listExt("scene", /\.js$/i),
      checks: listExt("scene", /\.mjs$/i),
    },
    sims: {
      modules: listExt("sims", /\.js$/i),
    },
    sky: {
      entry: "sky/sky_worlds.js",
      system: "sky/sky_system.js",
      modules: [
        "sky/asteroid_moon.js",
        "sky/cloud_spatial.js",
        "sky/redgiant.js",
        "sky/ringworld.js",
      ],
      checks: ["sky/fxc_fold_check.mjs"],
      assets: ["../assets/textures/sky", "../assets/audio/weather"],
    },
    terrain: {
      entry: "terrain/terrain.js",
      modules: ["terrain/terrain_base.js"],
      assets: ["../assets/textures/foliage"],
    },
    vegetation: {
      entry: "vegetation/vegetation.js",
      loader: "vegetation/vegetation_loader.js",
      modules: listExt("vegetation", /\.js$/i).filter(
        (p) => p !== "vegetation/vegetation.js" && p !== "vegetation/vegetation_loader.js",
      ),
      assets: ["../assets/textures/foliage"],
    },
    weather: {
      entry: "weather/weather_system.js",
      audio: "weather/weather_audio.js",
      checks: ["weather/weather_ground_test.mjs"],
      assets: ["../assets/audio/weather", "../assets/textures/sky/rain_streak.png"],
    },
  },
};
planned.set("extensions/manifest.json", JSON.stringify(extManifest, null, 2) + "\n");

const rootIndex = {
  schema: 2,
  name: "eidoverse-extras",
  description: "Asset library and runtime world extensions for eidoverse-worlds",
  domains: domainIndex,
  extensions: {
    manifest: "extensions/manifest.json",
    packages: Object.keys(extManifest.packages),
  },
};
planned.set("manifest.json", JSON.stringify(rootIndex, null, 2) + "\n");

let stale = 0;
for (const [rel, body] of planned) {
  const full = join(ROOT, rel);
  const cur = existsSync(full) ? readFileSync(full, "utf8") : null;
  if (CHECK) {
    if (cur !== body) {
      console.error(`STALE: ${rel}`);
      stale++;
    }
  } else {
    writeFileSync(full, body);
  }
}

if (CHECK) {
  if (stale) {
    console.error(`${stale} manifest(s) out of date — run: bun tools/build-manifest.ts`);
    process.exit(1);
  }
  console.log(`All ${planned.size} manifests up to date.`);
} else {
  const totalFiles = Object.values(domainIndex).reduce((s, d) => s + d.count, 0);
  console.log(`Wrote ${planned.size} manifests (${totalFiles} runtime asset files across ${ASSET_DOMAINS.length} domains + extensions).`);
}
