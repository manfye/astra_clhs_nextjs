# Frontage details and mature trees — 13 October 2026

## Directly inspected online photographs

- [Chung Ling High School, October 2022, wideshot, 2](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_(October_2022,_wideshot,_2).jpg), CW Tan / PenangLion, dated 13 October 2022, CC BY-SA 4.0. Inspected the 960 × 720 preview and file provenance. It shows a row of mature, irregular broadleaf trees beside the front drive, with forked trunks, gaps through foliage and varied crown heights. It is historical evidence, not a current tree inventory or species identification.
- [Yellow Penang Chung Ling High School](https://nickchan.net/yellow-penang-chung-ling-high-school/), Nick Chan: inspected the page's first close frontage photo and [the second tower close-up](http://farm8.staticflickr.com/7013/6708578335_e5c1fb40d3_z.jpg). The pictures show raised/dark English lettering on an entrance canopy, layered edges, pilasters and a narrow downpipe beside the left tower pilaster. Capture date not independently established. The yellow paint and older window colours are historical and are not adopted.
- [Official frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg), already inspected in this session's daylight pass: corroborates the tree-lined frontage and pale canopy with bronze/gold lettering. Capture date unknown; upload path is not capture-date evidence.

These identify the Penang National Type campus through its clock tower and frontage. No public photograph is copied into application assets; new sign and bark textures are original procedural artwork. User photographs remain outside `public/`.

## Applied interpretation

Six approximate frontage trees join the two existing gate trees in `data/entrance-tree-study.mjs`. Counts, locations, dimensions, branches and crown shapes are inferred to fit the model. Shared trunk inputs provide walking collisions. The central approach, both gates, west drive, classroom doorways and bell passage remain open. Crowns do not act as ground-level obstacles.

Each tree uses irregular outer foliage clusters plus six inner clusters for crown depth, curved tapered limbs and bark detail. Near/distant leaf batches use distance hysteresis; Low forces the reduced level. Matrix buffers update only when membership changes. All eight trees share three batches (wood and two leaf levels); the Low/overview geometry is bounded below 450,000 triangles in the check. This is a geometry budget, not measured mobile FPS. Species are not asserted.

The entrance canopy gains a fine lower fascia lip and inset soffit. An approximate painted downpipe and four clips follow the historical close-up, stopping above the canopy; its lower outlet is not invented. New pieces remain above ground-floor head height and do not alter door openings or collision. The faint existing English sign is a texture panel, not separate raised letters: only its bounded legacy panel is hidden and replaced with legible original artwork at the same modeled location. The rest of the shared material/geometry is retained for other consumers and normal cleanup.

The frontage camera is moved back to show trees, wings and the full tower, with a separate portrait field of view. OSM footprints and source IDs, source GLBs, Blender masters, upper-floor access limits and the requested staircase/toilet evidence boundaries are preserved.

## Local verification

Typecheck, production build, the viewer suite, navigation suite and `git diff --check` passed. Focused checks cover every new trunk, clear gates/drive, idle LOD caching, cluster membership, Low triangle budget, shared material/geometry isolation for the sign, and canopy/downpipe head clearance. Final browser checks at localhost:3003 covered the frontage overview, ground-level entrance, bell-passage walking selection, Daylight/Golden hour, Low/High and 390 × 844 mobile framing. The final captured browser log contained no warnings/errors. Preview: `/private/tmp/chung-ling-frontage-trees-2026-10-13.jpg`. This is local browser evidence; no deployment or physical-device performance claim is made.
