# Dewan game asset

This is a separate static asset derived from `../chung-ling-campus-architectural.blend`. It does not replace the editable campus or the existing website. Architecture is interpreted from the supplied photos, not surveyed.

- `dewan-game.glb`: self-contained glTF with embedded textures, 17 material batches, approximately 235,000 triangles. Transmission adds an extra rendering pass in Three.js.
- `dewan-game.blend`: the same batched hall, with the rest of the campus removed from this derived file.
- `dewan-collision.json`: 56 simple solid boxes and two floor surfaces in glTF/Three.js Y-up metres. Both routes around the mirror are clear for a 0.28 m character radius. Mirror and raised stage block direct walking.
- `textures/`: six baked tangent-space microstructure normal maps. Base colour, roughness, metalness, emission and glass transmission are explicit PBR values. These are tiled material textures, not baked lighting.
- `preview.html`: standalone Three.js asset inspection. From the repository root, run `python3 -m http.server 3011 --bind 127.0.0.1`, then open `http://127.0.0.1:3011/blender/game/preview.html`.

Rebuild with `/Applications/Blender.app/Contents/MacOS/Blender --background --threads 8 --python blender/scripts/export_hall_game.py`, then run `python3 blender/scripts/validate_game_export.py`.

The GLB has been loaded and visually checked in Three.js at the stage and rear gallery. The exported Blender file has only the hall scene. `validation.json` records file and collision-route checks. This is not a completed game: character control, lighting, audio, animated mirror reflection and interaction logic need engine integration. Full-campus LODs, texture atlases, realistic exterior reconstruction and mobile performance work remain outstanding. The high-detail campus foliage is deliberately not included in this asset.
