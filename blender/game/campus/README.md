# Combined campus game asset baseline

`campus-game.glb` contains the visible detailed campus from `../../chung-ling-campus-cars.blend`: reconstructed hall, front window openings, clock and lettering, roof tiles, field paint, roads, gates, classrooms and posed activity/character meshes. Hidden older geometry and the 900 high-detail canopy instances are excluded. The canopy LOD library supplies those placements separately.

`campus-game.blend` is a separate editable export scene with packed textures and a prepared viewport. The detailed source master remains unchanged.

Current asset: approximately 26 MB; the exact final mesh/material counts and hash are recorded in `validation.json`. Geometry uses Draco compression; an engine must provide a Draco decoder. Procedural surfaces are baked into standard textures. Terrain colour uses a seamless periodic 16-metre tile, while its normal map retains a smaller physical scale. Original image signs retain their UVs.

Serve the repository root locally and open `/blender/game/campus-preview.html` to inspect the combined scene in Three.js. The preview includes canopy instancing/LOD switching and distance-controlled glazing transmission. The aerial check displayed 620 draw calls and 1,524,824 triangles including the distant canopies. These are geometry/render counts, not FPS or mobile performance claims.

Reproduction order, using Blender background mode with `--threads 8 --python`:

1. `blender/scripts/export_campus_game.py`
2. `blender/scripts/optimize_campus_export.py`
3. `blender/scripts/rebake_game_turf.py`
4. `blender/scripts/prepare_game_viewport.py`
5. `python3 blender/scripts/validate_campus_game.py`

The actual compressed GLB was decoded and visually checked in Three.js at aerial and hall views. The derived Blender file was reopened and checked for scene count, meshes and packed textures. `validation.json` records GLB checks; `reopen-validation.json` records the saved Blender check.

The preview now includes a ground-level walk controller with keyboard movement, drag-to-look, a floating phone-size joystick, Escape and an explicit exit button. `navigation.json` supplies 819 obstacles and 20 solid building footprints from the existing navigation rules and exported tree placements. The hall uses its rebuilt geometry's collision boxes. Walkable heights follow the ground, field, front rooms and hall; upper storeys are intentionally inaccessible.

Run `node --experimental-strip-types scripts/export-game-navigation.mjs` to regenerate the navigation package, then `node scripts/check-game-campus-navigation.mjs`. Route checks cover both mirror passages in and out, both gates, the front barrier, the stage, long-step wall collision, floor height, and all 27 ground-floor classroom/office entrances and exits. Keyboard movement, joystick movement/release, look dragging, Escape and the exit button were checked in the local browser, including a 390×844 viewport. This is not a physical-phone performance test.

Bell and mirror interactions are restored in the combined preview: nearby E/tap rings the bell with a decaying swing and synthesized chime; the live mirror shows the white-shirt/green-shorts student following the player. Looking continuously for three seconds reveals 当年的你，现在还好吗？ character by character. Exiting, looking away or losing focus resets the dwell. Browser checks confirmed the reflection, caption, reset and E-triggered ringing state; audio playback was not independently listened to. The mirror now loads the separately rigged, shaped student from `../student/student-game.glb`, replacing the old block avatar. It has a subtle idle animation, white shirt, green shorts and packed fabric normals. It remains an original approximate character, with locomotion/deformation cleanup still outstanding.

Run `blender/scripts/export_interaction_manifest.py` in Blender after a source rebuild to preserve interactive object membership and pivot positions. The extra mirror/bell view buttons belong to this asset inspection preview, not the public explorer. They make the exported features easy to inspect. Walk starts at a valid ground-level inspection camera, otherwise at the main entrance. Portal/occlusion culling, finer spatial splitting, further material/draw-call reductions and device testing also remain outstanding. Neighboring buildings and unreferenced areas remain approximate massing; architectural dimensions are photo-inspired, not surveyed.

The latest regeneration includes the detailed seven-car set and the dewan finish/fixture pass. The shaped student remains a separate rigged GLB loaded by the preview. The old student membership is intentionally empty in `interactions.json`. Before rebuilding the export from a freshly generated car master, run `remove_legacy_car_duplicates.py -- --master-only`; the original campus snapshot contained a second material-batched set of box cars. Car positions, ground contact and old collision envelopes were validated, and the updated parking view was visually checked locally.

The combined preview now has warm directional sun shadows. Shadow coverage follows the inspection target or walking position, with 2048px maps on fine pointers and 1024px on coarse pointers. Static views reuse the cached map; movement, foliage LOD changes and bell rotation invalidate it. Transparent glazing and court paint do not cast opaque shadows. `node scripts/check-game-lighting.mjs` verifies eligibility, cache invalidation, movement snapping, coverage bounds and cleanup. Cars/buildings and the hall were visually checked locally; no physical-device FPS claim is made.

A subsequent duplicate audit found zero exact geometry/material matches and zero matching component bounds between the visible generic campus batches and named feature meshes. This examines base meshes and does not prove absence of all intersecting or modified surfaces. Reproduce using `audit_duplicate_geometry.py`, optionally with `-- --bounds-only`. No further geometry was removed by that audit.

Penalty kicks are restored in the combined preview. Walk near the field ball and use E or the nearby touch prompt; aim, height and power controls support a five-kick round, replay, and an explicit exit back to walking. The exported ball and goalkeeper animate with the original outcome rules. `node scripts/check-game-penalty.mjs` checks outcomes, duplicate kicks, replay and exiting mid-flight. Local browser checks confirmed entry, a scored kick and return to walking. Basketball is now restored as described below.

The basketball court now supports a nearby E/tap three-point shootout using the exported basketball meshes. Aim/power controls, five-shot scoring, replay, Space to shoot and Escape or an explicit exit return to walking. Ball ancestry is restored from the interaction manifest, keeping the source court transform. `node scripts/check-game-basketball.mjs` covers made/missed outcomes, locked input during flight, duplicate-shot guards, the round limit, replay and cancelling on exit. The local browser verified nearby entry, ball/hoop alignment, a missed shot, a successful three-pointer and Escape returning to walking. Physical-phone behavior has not yet been checked for these new sports panels.

The shootout loads the separate `../basketball/basketball-game.glb` prop, hiding the four older ball meshes while retaining their activity transform. Its embedded colour and tangent normal maps reproduce pebbled rubber and panel channels. `../../chung-ling-campus-sports.blend` contains the same replacement parented to the original Blender ball animation; `campus-game.glb` itself remains the static cars baseline.

A blue Kancil is added as an eighth parked car via `../kancil/blue-kancil.glb` and `placement.json`; the seven existing sedans remain. The preview adds its collision box before constructing walking navigation. The complete Blender master with this addition is `../../chung-ling-campus-kancil.blend`.
