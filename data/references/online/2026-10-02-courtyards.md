# Courtyard studies — 2 October 2026

School: SMJK Chung Ling, Air Itam, Penang (National Type). No private-school or Butterworth references used. Online photos were viewed directly in the browser; none are copied into public assets or used as textures.

## Inspected evidence

- [CLHS Amphitheatre.JPG](https://commons.wikimedia.org/wiki/File:CLHS_Amphitheatre.JPG), Eng Aun, September 2006, CC BY-SA 2.5. Inspected the 960 × 720 image and its file-page provenance. Visible evidence: broad brick-paved court, curved low red-brick planter, clipped green hedge, surrounding multi-storey academic buildings, blue-grey corridor railings and louvred windows. The photograph does not establish exact dimensions, compass orientation, current condition or coordinates. This is historical evidence.
- [CLHS Staff Canteen.JPG](https://commons.wikimedia.org/wiki/File:CLHS_Staff_Canteen.JPG), Eng Aun, September 2006, CC BY-SA 2.5. Inspected 960 × 720 image and provenance. Visible: shallow gable, cream walls, dark window grilles, slim flat covered walkway, black/white kerb. Kept as a future reference: no reliable match to a particular current mapped footprint was established, so no building was renamed or replaced from this photo.
- [National Type school photo category](https://commons.wikimedia.org/wiki/Category:Chung_Ling_High_School_(National_Type)) provided these leads. Similar-name school results were excluded.

## Applied interpretation

- Added an amphitheatre **historical study** within the existing eastern courtyard at local (40, -62). The courtyard is an available space in the existing model, NOT a verified geolocation of the photographed amphitheatre. Radius, brick courses, hedge density and paving dimensions are interpretive. Existing mapped buildings, source IDs and tree positions are retained.
- A low brick planter and clipped hedge echo the photographed forms; pavement artwork is original procedural texture generation. Appearance is not a pixel-matched replica and current 2026 conditions are unknown.
- Added an approximate paved terrace and two benches around the existing user-referenced bell. These landscaping details are design interpretation, not claimed photographic or surveyed evidence. Kept the bell's physical placement, collision and ringing mechanism. Pulled the overview camera back to frame the entire monument and its setting; walking still starts near the bell.
- New selectable amphitheatre destination and tour stop explicitly say “historical study.” Settings explain the placement limits and link to the photo.
- Shared layout inputs live in `data/courtyard-studies.mjs`. The packaging script copies them to the public viewer's data directory and rewrites the source import consistently. Model generation is in `blender/game/campus-courtyards.mjs`; walking collision and floor heights use the same inputs.
- The web viewer receives these refinements. Blender master and compressed GLB are unchanged; source photos remain outside `public/`.

## Verification

See `docs/reviews/2026-10-02-courtyard-studies.md` for the local verification record. None of these checks establish a surveyed reconstruction, physical-device performance or deployment.

The November courtyard pass uses staggered fired-clay courses with recessed mortar on the curved planter. The eastern approach frames the paving, hedge and galleries together, as in the archival photograph. The campus map links directly to the photograph at the amphitheatre and east academic courtyard stops.

## Amphitheatre hedge, 30 November 2026

The historical photo shows a low band of closely clipped, yellow-green foliage above the brickwork. The revised Blender study follows the same planter arc with small folded leaves, darker foliage below the tips and varied growth along the rim. The packed replacement submits 50,456 triangles in one mesh, down from 96,000. [Walking-height comparison](../../../docs/reviews/2026-11-30-amphitheatre-hedge.jpg).
