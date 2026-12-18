# Asset Catalog (`assets/`)

All shipped runtime media lives under `assets/` with one deterministic `manifest.json` per domain:

- `assets/avatars/manifest.json` — VRM avatars and preview thumbnails.
- `assets/animations/manifest.json` — VRMA humanoid locomotion, sitting, gestures, and emotes (including `sitting_normal_chair.vrma` baked via `tools/bake-seat-clip.ts`, plus `ska-band/`).
- `assets/models/manifest.json` — Standalone placeable GLB models grouped into 9 themes (`architecture`, `books`, `creatures`, `furniture-props`, `music`, `nature`, `robotics`, `ruins`, `vehicles`).
- `assets/sets/manifest.json` — Multi-part scene assemblies and layout JSONs (`corner`, `funeral`, `ocean`).
- `assets/audio/manifest.json` — Ambient wildlife (`ambient/`), book Foley (`books/`), and weather loops/thunder (`weather/`).
- `assets/textures/manifest.json` — Foliage/grass atlases (`foliage/`), particle sprites (`particles/`), and sky/celestial maps (`sky/`).
- `assets/fonts/manifest.json` — TrueType fonts and their OFL license files.
- `assets/defs/manifest.json` — Declarative content overlays and authoring presets migrated from `eidoverse-worlds` (`animations/_actionbar.json`, `avatars/*.json`, `flora/*.json`, `ground/_palette.json`, `library/credits.json`, `library/starters.json`, `sky/_presets.json` & `_clocks.json`, `structure/_palette.json`).

Authoring and bake sources (`*_src/`, raw `.blend` projects, `work/`) live separately under `sources/`.
