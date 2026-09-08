# Chung Ling — detailed Blender campus

Open **[chung-ling-campus-kancil.blend](chung-ling-campus-kancil.blend)** in Blender 5.2 or newer for the latest detailed campus master. It includes the reconstructed hall, detailed front architecture, roof tiles, ground materials and refined uniformed student. The sections below document the successive preserved versions. The earlier **chung-ling-campus.blend** is preserved as the original Form 6 architectural study.

## Original fine import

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

## September 8 refinement

The first refinement version is **[chung-ling-campus-refined.blend](chung-ling-campus-refined.blend)**, built from the saved fine master so its existing geometry and animations remain intact. It adds folded leaf canopies (the coarse crowns are hidden and retained), teal fabric curtain folds, individual timber stage boards with procedural grain, ceramic ridge caps and warmer exterior lighting. Cycles is configured for 64-sample final renders. The earlier masters remain available.

New additions are in collection **10 · Refinement / September 8**. Preview renders are in [renders/refined](renders/refined). Run `blender/scripts/refine_campus.py` with Blender in background to reproduce it; the script refuses to overwrite an existing refined file. These details are artistic interpretations, not surveyed construction details.

## Architectural hall rebuild

Open **[chung-ling-campus-architectural.blend](chung-ling-campus-architectural.blend)** for the latest hall rebuild. The previous hall is retained hidden. Collection 11 contains a new hall with real window apertures and transparent glass, vaulted ceiling panels, structural piers, folded teal curtains, fan guards, reflective sports flooring, timber stage, bowed proscenium fascia and mirror foyer. A tenth camera looks back from the stage toward the rear gallery. Exterior paint and terracotta now use restrained surface colour variation.

Viewport overlays and relationship lines are disabled in saved workspaces; those black guide lines are not part of the rendered architecture. The file opens with the hall camera selected. Use **Numpad 0** for its view and **F12** for the Cycles render. Packed textures and fonts make the file self-contained. Previews: [renders/architectural](renders/architectural).

This is an architectural visualization pass, not a photographic scan. Hall proportions and court markings are reconstructed interpretations of the supplied photos; the campus exterior still uses approximate building geometry. Rebuild with `blender/scripts/rebuild_photo_hall.py`; it reads the refined master and refuses to overwrite the architectural master. `architectural_finishes.py` supplies the shared finishing pass.
# Latest files

Use `chung-ling-campus-surfaces.blend` for the latest detailed editable campus. It adds 20,694 physical clay tiles across five roof sections, overlapping ridge caps, multi-scale turf and paving materials, mesh football markings and optional near-field grass geometry. The tile and grass meshes are separate so game LODs can replace or hide them at distance; runtime LOD switching is not yet implemented.

It includes the exterior pass from `chung-ling-campus-exterior.blend` and rebuilt dewan from `chung-ling-campus-architectural.blend`: twelve recessed front windows with real masonry openings, individual glass panes, latches, hinges and reveals; raised school lettering; a modelled Roman-numeral clock; leaf-based entrance shrubs; and a physical afternoon sky. Earlier masters remain available.

The exterior remains a photo-inspired reconstruction, not surveyed geometry. `scripts/refine_front_exterior.py` builds it from the architectural master; `scripts/validate_exterior.py` reopens it and ray-checks every new window opening. Review `renders/exterior/frontage.png` and `renders/exterior/windows.png` for the current result. Other building elevations, roofs, props and game LODs still require work before claiming a realistic, game-ready whole campus.

`game/dewan-game.blend` and `game/dewan-game.glb` are separate, batched hall assets with baked normal maps and collision metadata. See `game/README.md` for the local Three.js preview and current limitations. Full-campus realism and game optimization are still in progress; this is not yet a completed game-ready campus.

`game/vegetation/vegetation-lods.blend` contains the shared near/medium/far canopy assets. Its companion GLBs and 900 placements are tested in `game/vegetation-preview.html`, with distance switching and GPU instancing. See `game/vegetation/README.md` for measured geometry counts and the remaining full-campus integration work.

`game/campus/campus-game.blend` and `game/campus/campus-game.glb` now provide a combined, compressed campus asset baseline. `game/campus-preview.html` loads it with the canopy LODs for Three.js inspection. See `game/campus/README.md` for reconstruction scope, build commands, checks and outstanding gameplay/performance work.

## Refined student and game skeleton

The latest `chung-ling-campus-character.blend` adds a shaped student to the surfaces master and hides the older block avatar. The standalone [student source](game/student/student-character.blend) contains editable meshes, 16 named bones, skin weights and a subtle breathing loop. The [GLB](game/student/student-game.glb) is approximately 1.2 MB with 14 material batches and 32,779 triangles. White cotton shirt, collar, pocket, seams, buttons, green shorts, belt, hands, facial features, hair, socks and school shoes are modeled; the fabric normal texture is packed.

This is an original generic character study, not a scan or a likeness. The skeleton and weights support the preview idle; vigorous locomotion still needs deformation cleanup and animation work. The campus game preview loads this character separately and replaces the older posed avatar only in its live mirror. Earlier masters and the browser website remain intact.

## Dewan physical finishes

The newest campus master is `chung-ling-campus-hall-finishes.blend`, preserving the refined character and all prior architecture. Court paint is now 0.6 mm thick and flush with the floor rather than floating 8 mm bars. The sports floor has restrained colour and roughness variation; stage boards have directional grain and five timber tones. Acoustic lining has shallow perforation texture. Twenty fans now have blades, motor housings, mounts and electrical leads; the stage includes nine downlights, five spotlight fixtures, outlets and microphone cable. These are photo-inspired detailing choices, not a survey.

[Hall render](renders/hall-finishes/hall.png) and [rear render](renders/hall-finishes/hall-rear.png) were inspected in Cycles. `hall-finishes-validation.json` records the reopened master, paint height, fixtures and preserved student skeleton. Reproduce with `blender/scripts/refine_hall_finishes.py`; existing masters are protected.

The standalone `game/dewan-game.glb` was regenerated from this master: 26 material batches, 255,526 triangles, 19 embedded images, approximately 16.3 MB. The exporter now bakes linked base colour and roughness as well as normals, and selects physical-scale UVs explicitly. Both mirror routes still pass collision checks. Its local `game/preview.html` adds soft shadows, contact shading and antialiasing. The combined campus GLB was subsequently regenerated from the cars master and now includes this hall finish pass.

## Detailed parked cars

The newest master, `chung-ling-campus-cars.blend`, replaces all seven box cars with original generic compact sedans. Curved body/roof panels, open wheel arches, tyres, alloy spokes and brake discs, tinted glass, cabin seats/dashboard, wipers, mirrors, lamp lenses, grilles and door seams are modeled. Different metallic paint colours preserve the existing parking arrangement. Shared mesh data is used for repeated parts.

[Car render](game/cars/car-preview.png), [standalone Blender car](game/cars/compact-sedan.blend) and [GLB](game/cars/compact-sedan.glb) are available. The combined game preview has a **Car park** inspection view and was checked visually after removing a duplicate set of legacy box-car components embedded in the original campus batches. Vehicle envelopes and tyre contact height pass the existing parking collision bounds.

Rebuild with `build_detailed_cars.py` (protects existing output; deliberate regeneration uses `-- --replace-generated`), then `remove_legacy_car_duplicates.py -- --master-only`. The latter removes only whole connected components inside the seven original vehicle envelopes and preserves unrelated material-sharing geometry. Run the combined export/optimization/turf/viewport pipeline afterward. `cars/legacy-cleanup.json` records 84 duplicate components removed from both the master and the derived game asset during this pass.

## Basketball surface refinement

`chung-ling-campus-sports.blend` preserves the seven refined cars and previous campus details, replacing the old basketball with an original unbranded prop. It has baked rubber pebble normals, continuous recessed-looking panel channels and an inflation valve. The existing basketball parent retains its Blender shot animation. `game/basketball/basketball-detail.blend` is the standalone editable prop and studio preview; `basketball-game.glb` contains only the two prop meshes with embedded textures.

Rebuild with `build_game_basketball.py`, then `integrate_game_basketball.py`. The integration preserves the cars master and refuses to replace an existing sports master without `-- --replace-generated`. The combined static campus GLB still uses the cars baseline; the game preview replaces its legacy ball at runtime with this separate reusable prop.

## Blue Kancil

The latest `chung-ling-campus-kancil.blend` adds a blue, photo-inspired Kancil hatchback in empty parking bay local (8, -1). All seven existing sedans and the refined basketball remain. The car includes a short bonnet, tall five-door cabin, oval lamps, split grille, small silver wheel covers, mirrors, wipers and interior seats. Proportions are approximate, based on the user reference rather than measured vehicle drawings.

`game/kancil/blue-kancil.blend` retains separate editable parts; `blue-kancil.glb` batches geometry by material for the game. Rebuild with `build_blue_kancil.py`, then `optimize_blue_kancil.py` and `validate_blue_kancil.py`. The combined preview loads this reusable prop and its `placement.json` collision box separately from the static campus baseline. `node scripts/check-game-kancil.mjs` verifies the occupied bay and clear main parking aisle.

## High-resolution render and walking film

The [cinematic package](renders/cinematic/README.md) contains a 3840×2160 campus still, a ten-second 1920×1080/24 fps walking video and editable Blender animation files. Open `renders/cinematic/index.html` through the local server to view and download them. The MP4 was fully decoded and played through in the local browser; resolution, duration and frame-count evidence is in `renders/cinematic/delivery-validation.json`. The original campus master remains unchanged.

## Next.js integration

The main `/` route now hosts the detailed Blender explorer through a same-origin, full-viewport frame. The isolated document owns its Three.js controls and WebGL lifecycle. `/classic` retains the original procedural explorer as a lightweight fallback.

`npm run prepare:campus` copies runtime GLBs, navigation/interaction data, gameplay modules and the installed Three.js runtime into `public/campus/`. It runs automatically before development and production builds. Generated public copies are ignored; keep the source assets under `blender/game/` in version control. Runtime imports are checked during packaging. Rendering source `.blend` files and cinematic frames are not downloaded by the website.

The packaged interface removes preview diagnostics, keeps labels off, provides walk/exit/aerial controls and retains OpenStreetMap attribution. This integration does not publish or deploy the site.
