#!/usr/bin/env bun
/**
 * tools/strip-animations.ts: take out the data in a .vrma that nothing reads (vertex data the exporter left behind).
 *
 *   bun tools/strip-animations.ts <file.vrma>...           # rewrite each file in place
 *   bun tools/strip-animations.ts --check <file.vrma>...   # exit 1 if a file still has such data
 *
 * Only the binary data and the tables that point into it change. Every other part of the file (nodes, the VRM
 * extension, asset, copyright, extras) is kept as it is, and each file is compared with its original before it's written.
 * A file that has meshes, skins, images or sparse accessors is refused: those read data too, and this doesn't follow them.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

type Glb = { json: any; bin: Uint8Array };
const JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;

function read(file: Uint8Array): Glb {
  const dv = new DataView(file.buffer, file.byteOffset, file.byteLength), n = dv.getUint32(12, true);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(16, true) !== JSON_CHUNK || dv.getUint32(24 + n, true) !== BIN_CHUNK) throw new Error("not a GLB with one JSON and one BIN chunk");
  if (28 + n + dv.getUint32(20 + n, true) !== file.length) throw new Error("it has more than two chunks");
  return { json: JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + n))), bin: file.subarray(28 + n) };
}

function write({ json, bin }: Glb): Uint8Array {
  const kept = JSON.stringify(json, (_k, v) => (Object.is(v, -0) ? "@-0" : v)).replaceAll('"@-0"', "-0");   // JSON.stringify writes -0 as 0
  const text = new TextEncoder().encode(kept), n = Math.ceil(text.length / 4) * 4, out = new Uint8Array(28 + n + bin.length).fill(0x20, 20, 20 + n);
  const dv = new DataView(out.buffer);
  [0x46546c67, 2, out.length, n, JSON_CHUNK].forEach((v, i) => dv.setUint32(i * 4, v, true));
  out.set(text, 20); dv.setUint32(20 + n, bin.length, true); dv.setUint32(24 + n, BIN_CHUNK, true); out.set(bin, 28 + n);
  return out;
}

const samplers = (g: any) => g.animations.flatMap((a: any) => a.samplers);
const viewBytes = ({ json, bin }: Glb, i: number) => { const v = json.bufferViews[i], at = v.byteOffset ?? 0; return bin.subarray(at, at + v.byteLength); };

export function strip({ json, bin }: Glb): Glb {
  for (const k of ["meshes", "skins", "images"]) if (json[k]?.length) throw new Error(`it has ${k}`);
  if (json.accessors.some((a: any) => a.sparse) || json.buffers.length !== 1) throw new Error("it has sparse accessors or several buffers");
  const g = structuredClone(json);
  const accessors = [...new Set<number>(samplers(g).flatMap((s: any) => [s.input, s.output]))].sort((a, b) => a - b);
  const views = [...new Set<number>(accessors.map((i) => g.accessors[i].bufferView))].sort((a, b) => a - b);
  const parts = views.map((i) => viewBytes({ json, bin }, i));
  let at = 0; const starts = parts.map((p) => { const s = at; at = Math.ceil((at + p.length) / 4) * 4; return s; });
  const out = new Uint8Array(at); parts.forEach((p, i) => out.set(p, starts[i]));
  g.bufferViews = views.map((v, i) => ({ ...g.bufferViews[v], byteOffset: starts[i] }));
  g.accessors = accessors.map((a) => ({ ...g.accessors[a], bufferView: views.indexOf(g.accessors[a].bufferView) }));
  for (const s of samplers(g)) { s.input = accessors.indexOf(s.input); s.output = accessors.indexOf(s.output); }
  g.buffers = [{ ...g.buffers[0], byteLength: at }];
  return { json: g, bin: out };
}

/** The file without what nothing reads. Throws if the animation would change. */
export function stripped(file: Uint8Array): Uint8Array {
  const from = read(file), out = write(strip(from));
  if (!isDeepStrictEqual(seen(from), seen(read(out)))) throw new Error("the animation would change");
  return out;
}

/** What a reader of the animation sees: the whole JSON, with each sampler's data in place of its table numbers. */
function seen(f: Glb) {
  const { accessors, bufferViews, buffers, ...rest } = f.json;
  const data = (i: number) => { const { bufferView, ...a } = accessors[i], { buffer, byteOffset, ...v } = bufferViews[bufferView]; return { a, v, bytes: Buffer.from(viewBytes(f, bufferView)).toString("base64") }; };
  return { ...rest, animations: rest.animations.map((a: any) => ({ ...a, samplers: a.samplers.map((s: any) => ({ ...s, input: data(s.input), output: data(s.output) })) })) };
}

if (import.meta.main) {
  const files = process.argv.slice(2).filter((a) => a !== "--check"), check = process.argv.includes("--check");
  let before = 0, after = 0, stale = 0;
  for (const path of files) {
    const src = new Uint8Array(readFileSync(path)); let out: Uint8Array;
    try { out = stripped(src); } catch (e: any) { throw new Error(`${path}: ${e?.message ?? e}; nothing written`); }
    before += src.length; after += Math.min(src.length, out.length);
    if (out.length >= src.length) continue;
    stale++; console.log(`${path}: ${src.length} -> ${out.length}`);
    if (!check) writeFileSync(path, out);
  }
  console.log(`${files.length} files, ${stale} ${check ? "with data nothing reads" : "rewritten"}: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
  if (check && stale) process.exit(1);
}
