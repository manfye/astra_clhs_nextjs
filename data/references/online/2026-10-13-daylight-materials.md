# Daylight and surface appearance — 13 October 2026

Directly inspected the [official frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg) in the browser, cross-checked against the [SMJK Chung Ling website](https://wp.clhs.edu.my/). The clock tower and three-level front corridors identify the Penang National Type campus. Other-school search results were excluded.

Visible cues: pale painted masonry, green divided windows, shaded corridors, warm sunlit surfaces and irregular green/brown lawn colour. This image was already documented in the September photo passes and was re-inspected for this appearance pass. The upload path does not establish capture date or current conditions. No photograph is packaged or copied into a texture.

## Applied interpretation

- Golden hour and daylight now each set sunlight, sky/ground hemisphere fill, environment intensity and exposure together. Reduced fill gives corridor recesses and cast shadows more depth; the sky still follows the same sun direction. Colours, intensities and sun angles are artistic choices, not measured illumination, weather or geolocated solar positions.
- One original, deterministic 128 × 128 procedural texture supplies subtle plaster colour/roughness variation and warmer, irregular turf patches. It preserves existing colour/normal textures. The wear and dry patches are illustrative, not traced site features.
- Surface detail uses world coordinates, including instance transforms, and mipmapping for distant views. Plaster detail also reaches the added hall exterior and clock-tower reveals. No extra draw batches, geometry or continuous animation are introduced.
- The shared texture is disposed through the existing resource cleanup. Preset changes retain cached sun shadows and cached sky environments.

Mapped footprints, OSM IDs/attribution, walking floors, doors, collision boundaries and access limits are unchanged. No staircase or toilet configuration is inferred. This is a detailed web-viewer appearance pass; Blender masters and source GLBs are unchanged.

## Local verification

`npm run typecheck`, `npm run test:viewer`, `npm run test:navigation`, `npm run build` and `git diff --check` passed. Browser checks at localhost:3003 covered frontage/courtyard rendering, Daylight/Golden hour, Low/High, passage walking entry/exit, and 390 × 844 mobile rendering including the doodle view. No captured browser warnings or errors appeared. Screenshot: `/private/tmp/chung-ling-daylight-2026-10-13.jpg` (golden-hour courtyard view). These are local browser checks, not physical-device performance or deployment evidence.
