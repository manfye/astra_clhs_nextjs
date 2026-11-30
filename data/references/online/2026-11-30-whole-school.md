# Whole-school GLB and photographic review

The portable model represents SMJK Chung Ling in Air Itam, Penang. It assembles the detailed explorer, including the academic blocks, connected ground-floor rooms, hall, courtyards, gate, sports areas, Form 6 and comprehensive building. The online explorer also shows the surrounding streets and distant hills. The portable file includes the school and its immediate setting. The library, gym and locker corridor have individual files because their precise positions on the campus are unconfirmed.

## What changed after comparison

| Area | Evidence and modelling decision |
| --- | --- |
| Covered basketball court | A photograph in Jordan Lye’s August 2020 series shows faded blue and red acrylic, chalk-coloured line work, hoop netting, backboard fittings, a padded post and a roof frame. The Blender asset fits those details to the explorer’s existing two courts and hoop positions. The old G Block visible behind the photographed court has since been replaced. Exact court dimensions, paint wear and fittings are inferred. [Jordan Lye’s photographs](https://www.jordanlye.com/blog/2020/8/chung-ling-high-school-g-block) |
| Academic buildings | Historical classroom and courtyard views support projecting sills, shaded glazing and repeated window divisions. Blender now gives the two front annexes, transverse classroom elevations and long southern block dimensional window hoods, jambs, louvres and rainwater pipes within the existing model’s bay rhythm. Each asset carries its source footprint ID. The window type assigned to any particular bay is interpretive. [Academic reference review](2026-11-30-academic-courtyards.md) |
| Grounds and planting | The front field appears in the school photograph and public wide views. Goal-mouth wear and the fictional goalkeeper’s sportswear are original illustrative details. The mature, forked canopy in the frontage photographs and bell-garden view informed the additional 144 campus trees. Their feet stay at existing model placements. The Blender branches extend towards their existing crown clusters. [School frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg) · [Wide view and tree evidence](2026-10-13-frontage-trees.md) |
| Hall and covered spaces | The visibly shaded galleries in the references led to a comparison of sunlit and covered surfaces. A Blender ray bake estimates diffuse sky access throughout the assembled campus, using 32 upward samples per grid point and 16 height layers. The browser applies this to indirect illumination. The portable file carries a vertex-colour approximation on eligible static meshes. [Front gallery comparison](2026-11-29-blender-skills-frontage.md) |
| Air Itam context | The online setting adds 72 external building footprints and 161 street and path ways plus mapped rivers and land cover. The source extract retains OSM way IDs and the geographic origin in `data/air-itam-setting.json`. Building heights without mapped levels, roof forms, widths and colours are inferred. The gate street continues to follow the project's closer photographic study. [OpenStreetMap area](https://www.openstreetmap.org/#map=17/5.4032/100.2952) · [Attribution](https://www.openstreetmap.org/copyright) |

The [matched before/after views](../../../docs/reviews/2026-11-30-school-comparison.jpg) use fixed browser cameras. A [separate Cycles render](../../../docs/reviews/2026-11-30-school-model.jpg) shows the actual portable file opened in Blender. Public comparison photos are linked at source. The materials on the court and pitch were generated for the model.

## Packaging and reproduction

The assembled campus went from 163,633,136 bytes to 39,836,652 bytes. The static export keeps embedded images and OSM attribution. It welds equivalent vertices, quantizes geometry and uses meshoptimizer. The final packing step checks embedded image hashes and source-object metadata, and restores bump material information across the packer. The 18 runtime GLBs are packaged independently. Their selected versions total 27,986,120 bytes against 38,102,472 source bytes. The runtime optimizer checks decoded image pixels and geometry or animation streams.

```sh
npm run optimize:assets
npm run export:school
```

The exporter requires locally installed Chrome, Node dependencies, Python with Pillow and the cwebp executable. It binds its authoring server to loopback and writes the portable model under `blender/exports/`. The explorer’s **Settings & help → Download the school model (GLB)** link fetches it on demand. Interactive controls, mirror updates, games and the daylight selector run in the explorer. The separate model is a static snapshot.

For procedural asset regeneration on this Mac, run the installed Blender executable with background mode, factory defaults and a small fixed thread count. The 29 November launch produced a native SIGSEGV. The project previously observed an issue during sandboxed startup. The host-side background runs completed, including importing and rendering the final GLB with CPU Cycles. The macOS report alone does not isolate a Blender defect. [Blender crash troubleshooting](https://docs.blender.org/manual/en/dev/troubleshooting/crash.html)

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/scripts/build_secondary_facades.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/scripts/build_sports_court.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/scripts/build_pitch_finish.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/scripts/build_courtyard_trees.py -- --outside-courts
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/scripts/build_school_setting.py
```

The shelter bake takes an assembled school GLB as its argument after `--`. Use `blender/scripts/bake_school_shelter.py` and then regenerate the optimized assets and export. The renderer `blender/scripts/render_school_export.py` opens the final model in an empty Blender session and writes the aerial review image.
