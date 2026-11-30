# Architectural surface scans

The 1K JPEG source maps come from Poly Haven’s [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) and [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02). The assets are distributed under [CC0](https://polyhaven.com/license).

The filenames ending in `diff`, `nor_gl` and `rough` contain diffuse colour, OpenGL normal and roughness respectively. The Blender generator neutralises and narrows the diffuse range before applying the school paint palette. The game viewer projects the plaster over a 2.1 metre repeat and the concrete over 2.8 metres. These distances and the material assignments are visual approximations. The source scans represent example materials.

Run `blender/scripts/build_scan_library.py` in background Blender to rebuild the embedded map library, then run `npm run optimize:assets` and `npm run export:school`. The [matched gallery comparison](../../../docs/reviews/2026-11-30-gallery-surface-scans.jpg) uses a single camera and lighting preset.

The Blender planting assets use Rob Tuytel’s [Bark Brown 02](https://polyhaven.com/a/bark_brown_02), also CC0. The source covers roughly one metre. For the campus GLBs, the 1K colour scan was reduced to 768 pixels and the OpenGL normal map to 512 pixels, with the normal vectors renormalised after resizing. Their vertical furrows follow the length of each modelled branch. This material is a visual reference for rough bark. The tree species and individual bark patterns at the school are inferred.
