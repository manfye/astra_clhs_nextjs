# Chung Ling — detailed Blender campus

Open **[chung-ling-campus-fine.blend](chung-ling-campus-fine.blend)** in Blender 5.2 or newer. This is the current, separate Blender master. The earlier **chung-ling-campus.blend** is preserved as the original Form 6 architectural study.

## Current master

The current Three.js geometry was exported and imported into Blender, retaining the corrected campus layout and textured signs:

- Front playing field, both gates, connecting roads and perimeter barriers.
- Three-level front corridors, connected ground-floor classrooms and the Discipline Room.
- Full dewan, stage, curtains, ceiling, foyer and mirror with the left/right entrance route.
- Revised bell monument, Form 6 block and parking, covered sports court and other campus buildings.
- Yew napping at his desk, uniformed student, football goalkeeper and basketball props.

Blender additions include non-destructive edge bevels, procedural surface grain, tiled roof courses and gutters, classroom skirting, floor joints, sockets, fans, books, acoustic-panel detail and 900 shared-mesh leaf clusters. The foyer mirror uses a physically reflective material. Images used by the model are packed into the file; no external texture download is needed.

Collections separate imported campus geometry, dewan, people, sports, fine architectural additions, planting and cameras. Some imported architecture is grouped by material because the browser batches geometry for performance. New fixtures are separate, named objects; repeated fixtures and foliage share meshes. Use **Object → Relations → Make Single User → Object & Data** before making a unique edit to linked mesh data.

## Looking around

Nine named cameras cover the whole school, frontage, hall, mirror, Discipline Room, Yew, bell, gates and covered court. Select a camera and choose **View → Cameras → Set Active Object as Camera**, then **Numpad 0**. **F12** renders with Cycles. Preview images are in [renders/fine](renders/fine).

Use Blender's **View → Navigation → Walk Navigation** to inspect the scene. The saved viewport uses Material Preview; switch to Solid while editing if a lighter view is needed. Hide collection **06 · Fine planting** to reduce vegetation detail. The file uses CPU rendering for portability; enable your supported GPU in Blender Preferences and Cycles settings if desired.

The 240-frame timeline contains editable animation previews: bell swing at frames 1–70, Yew's floating Zs, a penalty shot and goalkeeper dive at 120–175, and a basketball shot at 180–235. The original imported sports balls are animated. These are keyframe demonstrations: interactive E controls, scoring, sound and walking collisions remain in the Three.js app.

## Accuracy

This is a photo-inspired, user-corrected reconstruction, not a measured survey or photogrammetry model. Known ground-floor interiors are included; unreferenced upper-floor interiors and other blocks remain exterior studies. The extra material and construction details are interpretations. See [reference notes](../data/references/README.md). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Rebuild the current master

1. Run `npm run dev`, open `http://localhost:3000/blender-export`, and choose **Export current campus**. This developer-only export writes `blender/source/current-campus.glb`; it does not alter the live scene or replace game assets.
2. From the repository root, run:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --threads 8 --python blender/scripts/build_fine_campus.py
```

The generator refuses to overwrite an existing fine master. Save manual edits to another filename before deliberately rebuilding with `-- --replace-fine-generated`. Preview images and reports are generated outputs. The original study has its own `build_campus.py` and is not overwritten by the new generator.

Reopen and validate the saved fine master:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background blender/chung-ling-campus-fine.blend --python blender/scripts/validate_fine_campus.py
```

Keep this detailed master separate from future optimized GLB game exports. Procedural materials should be baked and geometry optimized before using these extra details on mobile.
