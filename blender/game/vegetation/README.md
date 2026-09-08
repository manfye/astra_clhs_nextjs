# Campus canopy LOD library

Three shared canopy GLBs and the 900 placements from the detailed campus master. `vegetation-lods.blend` is an isolated, editable library; the campus master is preserved.

| Level | Triangles per canopy | Intended distance |
| --- | ---: | --- |
| Near | 14,400 | Under 18 m |
| Medium | 1,920 | 18–55 m |
| Far | 4 | Beyond 55 m |

Runtime hysteresis uses 16/20 m and 53/57 m transition bands to avoid rapid switching. `../vegetation-preview.html` implements per-level GPU instancing and uses the shared `../vegetation-lod.mjs` selector. It loads all 900 canopy placements. Matrices in `placements.json` are explicitly Blender Z-up, row-major; the viewer converts their basis to Three.js Y-up.

The far asset has an embedded RGBA cutout texture and glTF MASK alpha. Its illumination is baked and approximate under other lighting. It is not suitable for close viewing. Near and medium assets use vertex-coloured physical leaf geometry. This library contains canopies only; the existing campus trunks, architecture and collision remain separate.

Verified in the local Three.js preview: distant view 3,602 drawn triangles including the two-triangle ground, medium preset 51,502, close preset 283,702. Draw calls were 2, 3 and 4 respectively. These are geometry measurements, not an FPS benchmark or a claim about full-campus/mobile performance.

Rebuild with Blender `--background --threads 8 --python blender/scripts/build_vegetation_lods.py`. Check the actual GLBs with `python3 blender/scripts/validate_vegetation.py`. The derived Blender library was reopened and its texture packing checked.

Whole-campus integration, trunk detail, LOD transition blending and device performance testing remain outstanding.
