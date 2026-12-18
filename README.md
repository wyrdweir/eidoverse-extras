# eidoverse-extras

Open-source 3D asset library and runtime world extensions, optimized for [`eidoverse-worlds`](https://github.com/anima-research/eidoverse-worlds). A fork of SkyeShark's [`eidoverse-video`](https://github.com/SkyeShark/eidoverse-video) repository.

## Repository Layout

```text
eidoverse-extras/
├── assets/                   # Shipped runtime world media (clean serving root)
│   ├── animations/           #   VRMA humanoid locomotion, sitting, gestures, emotes (+ ska-band)
│   ├── audio/                #   Sound effects & ambience (ambient/, books/, weather/)
│   ├── avatars/              #   VRM avatars + preview thumbnails
│   ├── defs/                 #   Declarative content defs & presets (animations, avatars, flora, ground, library, sky, structure)
│   ├── fonts/                #   TTF fonts + OFL license texts
│   ├── models/               #   Standalone 3D GLB props, vehicles, rooms, creatures, and kits
│   │   ├── architecture/     #     room interiors, perimeter walls, street props
│   │   ├── books/            #     readable book GLB + spreads, covers, templates
│   │   ├── creatures/        #     animated wildlife (cactus wren, crow, tiger shark)
│   │   ├── furniture-props/  #     room/camp furniture, crates, servers, electronics, gadgets
│   │   ├── music/            #     ska band instruments & amps
│   │   ├── nature/           #     desert flora, houseplants, trees, crops
│   │   ├── robotics/         #     articulated robot models, textures, provenance
│   │   ├── ruins/            #     rubble, debris, derelict vehicles
│   │   └── vehicles/         #     cars, hovercars, helicopter, tank, heavy machinery
│   ├── sets/                 #   Multi-part scene assemblies & layout JSONs (corner, funeral, ocean)
│   └── textures/             #   Shared 2D textures & environment maps (foliage/, particles/, sky/)
├── extensions/               # Shipped runtime JS world extensions (sky/, terrain/, weather/)
├── sources/                  # Unshipped authoring/bake files opened in Blender/Substance (*_src/, work/)
├── tools/                    # Standalone asset scripts + archived upstream video pipeline
│   ├── build-manifest.ts     #   Generates per-domain manifests + lightweight root index
│   ├── bake-seat-clip.ts     #   Bakes humanoid VRMA sitting clips
│   ├── make-bighead-vrm.ts   #   Generates test/stylized VRM variants
│   └── video-pipeline/       #   Upstream video-production scripts, modules, voicebox, synthkit, dlss5nr
├── docs/                     # Asset catalog & extension guides
├── manifest.json             # Lightweight root index pointing to per-domain manifests
├── CREDITS.md                # Third-party attributions & licenses
└── LICENSE
```

**`assets/models/` vs `assets/sets/`:** `models/` holds standalone placeable props, vehicles, rooms, creatures, and modular kits; `sets/` holds multi-part scene assemblies paired with their layout JSONs and set documentation (`corner`, `funeral`, `ocean`).

## Manifests

Each runtime domain carries its own deterministic `manifest.json` (`assets/<domain>/manifest.json`, `extensions/manifest.json`), indexed by the lightweight root `manifest.json` so tools can list avatars or skies without scanning the repository.

Regenerate or verify manifests with:

```bash
bun tools/build-manifest.ts
bun tools/build-manifest.ts --check
```

## Cutover Map (`prod-serving` → `spring-cleaning`)

All files in this reorganization were moved with pure `git mv` (zero deletions, preserving full upstream history via `git log --follow`). Whenever `eidoverse-worlds` is ready to cut over from legacy `eidoverse/...` paths, generate the complete old→new alias map directly from git:

```bash
git diff -M --name-status prod-serving..spring-cleaning
```

## Notes on `tools/video-pipeline/` and `sources/`

- `sources/` holds raw Blender/Substance authoring directories (`*_src/`) and upstream film/bestiary production trees (`sources/work/`).
- `tools/video-pipeline/` preserves the upstream video-production scripts, modules, and audio/rendering tools (`dlss5nr/`, `synthkit/`, `voicebox/`, `scripts/`, `modules/`, `docs/`, `tools-guides/`) with their original relative references unmodified as an organized holding area prior to curation.
