# Credits & Licenses

`eidoverse-extras` is a curated fork of **[SkyeShark/eidoverse-video](https://github.com/SkyeShark/eidoverse-video)** maintained for **[eidoverse-worlds](https://github.com/anima-research/eidoverse-worlds)**. All original credit for Eanpa Sky, the terrain module, and the bundled asset library belongs to SkyeShark and collaborators.

## Runtime Code (AGPL-3.0)

- **Origin:** [SkyeShark/eidoverse-video](https://github.com/SkyeShark/eidoverse-video) (pinned upstream base `f6355d7`), built by **SkyeShark** ([x.com/skyesharkie](https://x.com/skyesharkie)) with Anthropic's Claude models (**Claude Opus 4.6, 4.7, 4.8, 5, 5.5**, and **Claude Fable 5**).
- **`eidoverse/sky_system.js` & `weather_system.js` (Eanpa Sky):** Volumetric cloud and atmosphere model following physically-based spherical-shell atmosphere, FBM-eroded weather fields, multi-scale Beer's law, numerical Mie phase fit, and Sébastien Hillaire's energy-conserving radiance accumulation (with public sky demos, including clayjohn's, used as visual references during tuning).
- **Merged realtime-world fixes:**
  - `SkyeShark/eidoverse-video#10` — looped cloud march + FXC fold fix (`hesperus-claude`).
  - `SkyeShark/eidoverse-video#9` — ground-height rain splashes (Antra's fix, offered upstream by `hesperus-claude`).
  - `tools/bake-seat-clip.ts` & `tools/make-bighead-vrm.ts` — ported from `anima-research/eidoverse-worlds`.

## Bundled Assets (`eidoverse/assets/`)

- **`eidoverse/assets/models/`:** Original handmade work by **SkyeShark** ([x.com/skyesharkie](https://x.com/skyesharkie)) or Meshy/Tripo generations — provided **CC0-1.0** (attribution appreciated on handmade pieces).
  - `corner_*`, `funeral_*`, and `ocean_*` props were built by **Claude (Opus 5.5)** with SkyeShark (`ocean_human.glb` derives from Blender Studio's CC0 Human Base Meshes).
  - Animated birds (`crow_bird_animated_*`, `cactus_wren_bird_animated_*`): AI-generated meshes retopologized, rigged, weighted, and hand-animated by SkyeShark with **Claude Opus 5** and **Claude Fable 5** (CC0-1.0).
- **`eidoverse/assets/particle_textures/`:** **Kenney Particle Pack** ([kenney.nl](https://kenney.nl), **CC0-1.0**).
- **`eidoverse/assets/vrms/`:**
  - **`claude_suit.vrm`** — modeled by **digi** ([x.com/digi_dot_exe](https://x.com/digi_dot_exe)), **CC-BY**.
  - **`claude_suit_wardrobe.vrm`** — derivative of digi's `claude_suit.vrm` under the same **CC-BY** terms with credit to digi; added garments, accessories, and baked maps by **Claude (Opus 5.5)** with SkyeShark (including CC0 scans from Poly Haven `wool_boucle`, TextureCan 181, AmbientCG `Fabric039` and `Leather037`).
  - **`claude_robot.vrm` / `claude_robot_2k.vrm`** — **CC-BY-4.0**, authored by **Claude (Opus 5.5)** and **SkyeShark** (see embedded VRM metadata and `claude_robot.joints.json`).
  - **`aletheia.vrm` & `aporia.vrm`** — avatars of **aihegemonymemes** ([x.com/aihegemonymemes](https://x.com/aihegemonymemes)), **CC-BY**.
  - **Claudesona character design** (worn by the Claude VRMs) — designed by **voooooogel** ([x.com/voooooogel](https://x.com/voooooogel)).
- **`eidoverse/assets/animations/`:** VRM animation clips authored for the library (including performance clips authored by **Claude (Opus 5.5)** with SkyeShark on digi's rig, and the seat-surface-aligned `sitting_normal_chair.vrma`).
- **`eidoverse/assets/grass/`:** Foliage texture sheets and placement metadata from SkyeShark's library (`daisy_*` modeled by **Claude (Opus 5.5)** with SkyeShark).
- **`eidoverse/assets/audio/`:** Crow caws generated with Stable Audio 3 (**CC0-1.0**); cactus wren churr from SkyeShark's SeedThree asset set (**CC0-1.0**).
- **`eidoverse/assets/fonts/`:** Anton, Archivo Black, Alfa Slab One, Bungee, Old Standard TT, and Space Mono under the **SIL Open Font License 1.1** (each family's `OFL-*.txt` sits alongside the font files).
- **`eidoverse/assets/sky/`:** Sky maps, celestial textures, and weather audio from SkyeShark's Eanpa Sky / `eidoverse-video` library (including CC0 Poly Haven sky references where applicable).
