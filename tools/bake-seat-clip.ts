// bake-seat-clip: regenerate or verify eidoverse/assets/animations/sitting_normal_chair.vrma lowered onto the seat.
// The upstream eidoverse-video clip is floor-origin, while eidoverse-worlds seats place the root on the seat surface,
// so the hips translation Y track is lowered by Δ ≈ 0.409 (createVRMAnimationClip rescales it per rig).
//
// USAGE
//   bun tools/bake-seat-clip.ts --check                    # verify the committed clip hash (no upstream needed)
//   bun tools/bake-seat-clip.ts --src /path/to/stock.vrma  # re-bake from pristine upstream sitting_normal_chair.vrma
//   bun tools/bake-seat-clip.ts --src ... --delta=0.42     # calibration round (recorded hash not claimed)

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { stripped } from "./strip-animations.ts";

const deltaArg = process.argv.find((a) => a.startsWith("--delta="));
const DELTA = deltaArg ? Number(deltaArg.slice("--delta=".length)) : 0.409;
if (!Number.isFinite(DELTA)) { console.error("bad --delta"); process.exit(1); }

const srcIdx = process.argv.indexOf("--src");
const SRC = srcIdx >= 0 ? process.argv[srcIdx + 1] : null;

// Exact upstream bytes Δ was derived against, and the expected lowered output hash:
const EXPECT_SRC = "c5f1828ffb222875f1ef1201189f032d22984ece24cc12122e7e450977dcb3e1";
const EXPECT_OUT = "e5bc31dd731b8d1e5fec7c28297e23d4f8ad97303a518e092a6e7cc27d56abc0";

const REL = "assets/animations/sitting_normal_chair.vrma";
const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, REL);

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

function bake(src: Uint8Array): Uint8Array {
  const buf = new Uint8Array(src);
  const dv = new DataView(buf.buffer);
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jsonLen)));
  const binStart = 20 + jsonLen + 8;

  const anim = json.animations[0];
  const chans = anim.channels.filter((c: any) => c.target.path === "translation");
  if (chans.length !== 1) throw new Error(`expected 1 translation channel, found ${chans.length}`);
  const acc = json.accessors[anim.samplers[chans[0].sampler].output];
  if (acc.componentType !== 5126 || acc.type !== "VEC3") throw new Error("hips track is not float VEC3");
  if (acc.min || acc.max) throw new Error("accessor carries min/max — bounds would need updating too");
  const shared = anim.samplers.filter((s: any) => s.output === anim.samplers[chans[0].sampler].output);
  if (shared.length !== 1) throw new Error("output accessor is shared — an in-place edit would leak");

  const bv = json.bufferViews[acc.bufferView];
  const base = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  for (let i = 0; i < acc.count; i++) {
    const off = base + i * 12 + 4;
    dv.setFloat32(off, dv.getFloat32(off, true) - DELTA, true);
  }
  return buf;
}

if (process.argv.includes("--check") && !SRC) {
  const have = existsSync(OUT) ? sha(readFileSync(OUT)) : "(absent)";
  const ok = have === EXPECT_OUT;
  console.log(`${ok ? "OK" : "MISMATCH"}  committed=${have.slice(0, 16)} expected=${EXPECT_OUT.slice(0, 16)}`);
  process.exit(ok ? 0 : 1);
}

if (!SRC || !existsSync(SRC)) {
  console.error("usage: bun tools/bake-seat-clip.ts --check | --src /path/to/pristine/sitting_normal_chair.vrma [--delta=0.409]");
  process.exit(1);
}

const src = readFileSync(SRC);
const srcSha = sha(src);
if (srcSha !== EXPECT_SRC) {
  console.error(`upstream clip changed:\n  expected ${EXPECT_SRC}\n  found    ${srcSha}\nRe-measure Δ against the new bytes; do not reapply the old one.`);
  process.exit(1);
}

const out = stripped(bake(src));
const outSha = sha(out);

if (process.argv.includes("--check")) {
  const have = existsSync(OUT) ? sha(readFileSync(OUT)) : "(absent)";
  const ok = have === outSha && outSha === EXPECT_OUT;
  console.log(`${ok ? "OK" : "MISMATCH"}  committed=${have.slice(0, 16)} rebuilt=${outSha.slice(0, 16)} expected=${EXPECT_OUT.slice(0, 16)}`);
  process.exit(ok ? 0 : 1);
}

writeFileSync(OUT, out);
console.log(`baked Δ=${DELTA} → ${OUT}`);
console.log(`  src ${srcSha.slice(0, 16)}  out ${outSha.slice(0, 16)}  ${out.length} bytes`);
if (deltaArg) console.warn("  calibration bake (delta overridden) — recorded hash NOT claimed");
else if (outSha !== EXPECT_OUT) console.warn(`  WARNING: output differs from recorded hash ${EXPECT_OUT.slice(0, 16)}`);
