# Academic blocks and courtyards

All references concern the Chung Ling National Type school in Air Itam, Penang. Two sets of matched Daylight views show the changes at the same camera positions. [Academic blocks](../../../docs/reviews/2026-11-30-academic-galleries.jpg) · [Courtyards](../../../docs/reviews/2026-11-30-courtyards.jpg)

| Area | Visible in the source | Interpretation in the detailed explorer |
| --- | --- | --- |
| West and east academic wings | The historical Block C image shows shade behind pale columns, open steel railings alternating with solid panels, and tiled roofs. The amphitheatre image also shows louvres on the surrounding academic buildings. [Block C](https://commons.wikimedia.org/wiki/File:CLHS_Block_C.JPG) · [Amphitheatre](https://commons.wikimedia.org/wiki/File:CLHS_Amphitheatre.JPG) | The two mapped wings have recessed upper galleries with returns, soffits, piers, rail sections and recessed joinery. Blender sampled sky access at the new surfaces. The ground-floor louvres fit the fixed panes of the existing five modelled classrooms on each side. The door bays follow the existing room geometry. |
| Form 6 | Vertical fins project in front of shaded upper windows, with horizontal edges at the floor and roof. [Form Six Block](https://commons.wikimedia.org/wiki/File:CLHS_Form_Six_Block.JPG) | The deeper fins now meet the continuous floor and roof bands along the front edge of the existing model. The roof view shows the depth and alignment. |
| Amphitheatre | The court has worn reddish interlocking pavers, patchy darker areas and a curved clay-brick planter. [Amphitheatre](https://commons.wikimedia.org/wiki/File:CLHS_Amphitheatre.JPG) | The original Blender material has interlocking shoulders, rounded joints, colour variation and roughness variation across the whole court. |
| Bell garden | Forked broadleaf trees frame the bell. Paths and exposed soil have different colours and textures. [Bell photograph](https://commons.wikimedia.org/wiki/File:Photo_6246609815967221692_y.jpg) | The garden uses distinct baked soil and stone-path materials. Branches follow the existing planting centres and crown placements across both courtyards. The 22 trees are model placements. Species, crown widths and forks are illustrative. |
| Comprehensive building | The school publication shows galleries around a modern court. Later aerial evidence informed the existing partial cover. [Chung Ling Voice, pp. 33–34](https://online.fliphtml5.com/hovfo/lnnm/#p=32) · [Earlier aerial comparison](2026-10-02-comprehensive-building.md) | The courtyard glass reflects a small panorama ray-baked in Blender from the viewer's actual gallery, railing and overhead geometry. The reflection is sampled from one position. |

The east-wing comparison retains the original camera position for both images. The revised East academic courtyard bookmark moves forward to give a clearer view past the foreground leaves.

The academic and Form 6 photographs date from 2006. They establish architectural features visible then. Current finishes, gallery depths, room layouts and the assignment of Block C to a particular mapped wing remain uncertain. The local dimensions serve the visual reconstruction. The two academic source ways are 276946661 and 276946663. Form 6 uses 276973517. The original [building evidence notes](2026-10-13-campus-buildings.md) record the footprint and roof reasoning. Photographs were used for comparison and are outside the served assets.

## Reproducing the exports

From the repository root, run the four generators separately with the installed Blender executable. On this Mac the exports succeeded with approved host access, factory startup settings and two worker threads.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --threads 2 --python-exit-code 1 --python blender/scripts/build_academic_galleries.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --threads 2 --python-exit-code 1 --python blender/scripts/build_courtyard_finishes.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --threads 2 --python-exit-code 1 --python blender/scripts/build_courtyard_trees.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --threads 2 --python-exit-code 1 --python blender/scripts/bake_court_reflection.py
npm run prepare:campus
```

The reflection generator uses the project's installed Node dependencies to read the viewer geometry. The four assets live under `blender/game/academic/`. Each detail can load and retry independently. A failed gallery download leaves the existing shell and walkthrough available.

## Checks in the served scene

In the west wing a ray at upper-floor height reached the gallery back at local X −51.76, around 2.71 m behind the railing. The equivalent east-wing ray hit X 62.76, the same modelled setback. At ground level a ray through a sampled doorway in each wing reached the opposite classroom wall. The navigation suite exercises the ground-floor routes. Upper floors remain exterior studies.
