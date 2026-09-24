# Performance pass 2 — 23 September 2026

## Measured improvements

| Measurement | Before | After | Scope |
|---|---:|---:|---|
| Campus GLB | 25,573,592 B | 18,594,288 B | 27.29% smaller file |
| All seven viewer GLBs | 32,688,992 B | 24,925,812 B | 7,763,180 B saved; 23.75% |
| Collision queries | 155.41 ms | 23.92 ms | 78,756 deterministic positions, Node CPU benchmark; 6.50× in this run |
| Diagnostic publications over 60 frames / second | 60 | 4 | Deterministic scheduler test, plus a final idle publication |

## Changes and safeguards

- Lossless WebP (`-exact`) replaces embedded PNGs only where smaller. Encoder and serialized-output checks confirm identical decoded RGBA pixels. Texture dimensions are unchanged.
- Geometry, animation buffer bytes, mesh/material definitions, scene nodes and source IDs remain unchanged. Identical binary chunks share storage.
- Original GLBs and Blender files are retained. Build-time source/output hash verification selects derivatives only when current and intact; tests cover absent manifest, stale source, corrupt derivative and missing derivative.
- An indexed collision broad phase replaces a scan of all 819 original obstacles (plus the added car collision). Original rectangle/polygon distance tests still determine blocking. Dense samples, grid seams and exact/near obstacle edges returned identical results.
- Standing still avoids zero-distance collision queries. Hidden map headings are not rewritten. Diagnostic text and dataset writes are sampled rather than running every frame.

## Validation

Passed: typecheck, production build, viewer regression tests, both procedural and detailed navigation suites, performance/asset validation, and diff whitespace checks. Regeneration validated decoded texture equality using Pillow. CPU benchmarks are machine/run-dependent and are not browser FPS measurements. The reduced GLB size does not imply reduced decoded texture/GPU memory.

Browser verification uses the local production server after restart so newly added static modules are registered. No deployment or physical-device performance claim is made.

Final local browser checks: optimized frontage textures rendered; dewan walking and the mobile map worked at 390 × 844; the on-demand basketball model loaded and accepted a shot. All seven GLBs in generated `public/campus` were SHA-256 checked against the verified manifest. The source models and navigation data were not modified.
