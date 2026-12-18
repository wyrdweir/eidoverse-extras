# Sky & Weather Extensions (`extensions/sky/`, `extensions/weather/`)

Runtime world sky and weather modules consumed by `eidoverse-worlds`:

- `extensions/sky/sky_worlds.js` — World sky presets and adapter entry point.
- `extensions/sky/sky_system.js` — Atmospheric scattering, clouds, sun/moon, starfield, and WebGPU/WebGL2 shaders (includes looped cloud march from PR #10).
- `extensions/sky/asteroid_moon.js`, `cloud_spatial.js`, `redgiant.js`, `ringworld.js` — Celestial body and volumetric cloud modules.
- `extensions/sky/fxc_fold_check.mjs` — Windows FXC WebGL2 shader equivalence check.
- `extensions/weather/weather_system.js` & `weather_audio.js` — Precipitation, wind, and ground-height rain splashes (includes PR #9).
- `extensions/weather/weather_ground_test.mjs` — Ground-height splash verification check.

Runtime textures and audio referenced by sky/weather live under `assets/textures/sky/` and `assets/audio/weather/`.
