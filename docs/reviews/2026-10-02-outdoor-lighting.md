# Outdoor atmosphere and reflection pass — 2 October 2026

The previous render had a uniform background and a studio reflection environment. This pass adds Three.js's bundled analytic Sky model, using hazy outdoor presets and a shared sun direction for both the sky and the actual shadow-casting light. Golden hour retains warmth with a reduced orange cast. Daylight uses a higher sun direction. These are artistic presets, not measured weather or a geographically calculated solar position.

The sky is also baked into the environment map, replacing the RoomEnvironment studio. Each of the two presets generates its reflection map once and caches it; neither updates in the render loop. Cached targets are disposed when the viewer unloads. The sky and context ground explicitly cannot cast shadows onto the campus. A lighting selection made before the campus loads is respected when its shadow controller starts.

## Files

- `blender/game/campus-light-presets.mjs`: shared sun vector, colour, intensity, haze and horizon settings.
- `blender/game/campus-appearance.mjs`: analytic sky, fog, environment cache and cleanup.
- `blender/game/campus-lighting.mjs`: matching sun/shadows and non-occluding environment geometry.
- `blender/game/campus-viewer.mjs`: initialization, preset switching and disposal.

No building geometry, source IDs, collisions, room access, tree placements or historical-reference claims changed. No remote texture service or new package dependency was added. The diffuse outdoor environment makes pale masonry brighter and gives metal and glass an outdoor lighting response; it does not correct approximate dimensions or substitute for facade modeling.

## Verification

- The new atmosphere test first failed against the original flat background, then passed with the sky implementation.
- Tests cover sky existence, sun-vector agreement for both presets, background meshes not casting shadows, cached idle shadow projection, and disposal of sky geometry/material.
- Typecheck, viewer suite and production build passed. `git diff --check` passed.
- Browser review: desktop frontage, daylight → golden-hour switching, 390 × 844 bell courtyard. No browser console errors captured. Saved desktop view: `2026-10-02-outdoor-lighting.jpg`.
- No physical-device FPS, deployment or full-campus fidelity claim is made. The environment cache is verified by code inspection; headless tests do not exercise WebGL PMREM allocation.

Remaining large visual differences include repetitive academic facade details, tree silhouettes/leaf distribution, and incomplete context beyond campus. Earlier bell/memorial/amphitheatre studies remain subject to their documented placement and historical limits.
