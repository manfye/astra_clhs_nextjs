# Chung Ling — separate Blender architectural study

Open **chung-ling-campus.blend** in Blender 5.2 or newer. This is an editable modeling project; the existing Next.js / Three.js explorer and its assets are unchanged.

## What is in this version

- Mapped campus footprint and building massing, with OSM IDs retained on building shells.
- Detailed Form 6 T-shaped block: separate floors, wall piers, real door/window openings, glazing, three furnished ground-floor teaching areas, fan components, open door leaves, a covered corridor, gutters and downpipes.
- Removable roof sheets, ridge caps and tile ribs; parking bays and individually editable cars.
- Covered court with separate canopy, steel trusses, markings and hoops; lathed hollow bronze bell and crown; clock tower; trees and four cameras.
- Procedural plaster, paving and asphalt materials, bevels on selected close-up objects, Cycles lighting and denoising.

Collections 01–09 organize the scene. Inside **03 · FORM 6**, hide **Roof tiles / removable** and the upper slab objects in **Floors** to inspect the classroom furniture. Components are named by function. Repeated objects share mesh data to keep the file small: use *Object → Relations → Make Single User → Object & Data* before making a unique mesh edit.

Press **Numpad 0** for the Form 6 camera and **F12** to render. Other cameras are in collection 09. Use Blender's own Walk Navigation for visual inspection; this file does not implement game physics, collisions or stairs.

## Accuracy and scope

This is a separate procedural reconstruction from the same campus footprint data, not a full export of every object in the browser scene. Form 6 is the first detailed hollow building; other campus buildings remain exterior massing. Browser-only classroom/hall studies and gameplay are not duplicated as complete Blender assets.

The user identified the T-shaped building beside the covered court as Form 6. The footprint follows OSM way 276973517. Storeys, roofs, teaching-area partitions, door positions, furniture, parking layout and vegetation are interpretations, not surveyed dimensions. No photogrammetry or current architectural survey was available. See `../data/references/README.md` for the supplied references. Map data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright.

## Rebuilding

From the repository root:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --threads 6 --python blender/scripts/build_campus.py
```

The script refuses to overwrite an existing `.blend` by default. Save manual work under a different filename before deliberately rebuilding the generated file with `-- --overwrite-generated`. Renders and build reports are generated outputs and may be replaced by a rebuild. Keep the editable master separate from future optimized game exports.

For a future Three.js asset pass, export selected collections to GLB only after reducing geometry, baking procedural materials into textures and creating collision meshes. This version does not automatically replace any runtime geometry.

Blender API reference used for the generator: https://docs.blender.org/api/5.0/bpy.types.BlendDataMeshes.html.
