# User-provided visual references — 2026-09-07

Latest appearance pass: [13 October 2026 daylight and materials](online/2026-10-13-daylight-materials.md), based on re-inspection of the official frontage photo. Lighting and generated surface variation remain artistic approximations.

Latest geometry/detail pass: [13 October 2026 frontage and trees](online/2026-10-13-frontage-trees.md), using an additional 2022 wide photo and historical tower close-ups. New tree placements, canopy finishes and downpipe dimensions remain inferred.

Wider campus follow-up: [13 October 2026 other buildings and courtyards](online/2026-10-13-campus-buildings.md) records academic roof studies, Form 6 roof/window refinements, comprehensive-building glazing/rails, courtyard hedge detail and campus-wide foliage improvements. Historical photos and the labelled supplier aerial are used with explicit capture-date and measurement limits.

These photographs were supplied by the user for modeling. They are stored as local reference inputs, not exposed as application assets under `public/`. Copyright remains with the original photographers; no redistribution licence was supplied. No pictured people are reconstructed.

- `classroom.png`: dark desks, blue plastic chairs, pale walls, whiteboards flanking a central display. Ceiling fans, exact dimensions, text on screens and seating layout are imagined. A clear centre aisle supports walkthrough navigation.
- `bell.png`: a suspended bronze bell, four gold open-frame supports, decorative circular crown, two lower rings and stepped circular plinth. Dimensions and the chosen courtyard location (-30, -70 local metres) are approximate; planting avoids the sculpture footprint.
- `hall.png`: green court floor with white markings, individual wood-topped exam desks, pale chairs, dark-green curtains, pale columns, wood-toned end wall and 愛吾鍾靈 inscription. The model uses an illustrative 24 × 36 m room and 88 desks. The photo is not confirmed to depict a particular named hall.

User supplied the article text at https://zh.wikipedia.org/wiki/槟城鍾灵国民型华文中学 . Its facilities section identifies Huai Ze Hall (懷澤堂), describes classroom blocks and discusses a replacement comprehensive building after G Block's demolition. These descriptions are contextual source claims, not proof that the current OSM shapes are up to date. No current building remapping was inferred from the prose. The 2017 commemorative-bell mention is not assumed to identify the pictured sculpture.

The original classroom and hall studies remain standalone views. The connected campus now reuses the classroom study in ten approximate ground-floor rooms across the two long mapped academic wings. These partitions and door locations are an interpretation, not surveyed room placements. Entry and exit switch scene visibility; returning to campus restores exterior camera limits. Walk mode has approximate furniture and wall collision boundaries. It does not model doors, stairs or navigation across floors.

## Form 6 area — user correction, 7 September 2026
The user supplied a screenshot of the southern campus and stated this area should contain the Form 6 block and car park. We interpret the existing T-shaped OSM building `276973517` beside the covered sports court as the identified block. Its mapped footprint is retained. The two-storey appearance, name board, covered eastern walkway, asphalt parking layout, bay count and parked cars are inferred, not surveyed or verified from building photographs. Random planting is excluded from this area. The car park and exterior covered walkway are navigable; the original building remains solid and its rooms are not enterable.

## Front orientation — user clarification, 7 September 2026
The user confirmed the playing field is at the front of the school. The default aerial camera now approaches from the field side, facing the clock-tower façade. Field and building coordinates are unchanged; the plan remains north-up.

## Front corridors — user photographs, 7 September 2026
The user supplied front-on and close-up photographs showing three levels, open side corridors with solid parapets, recessed classroom openings, and a projecting Art Deco central clock entrance. The front edge of OSM complex 276946665 is recessed in the render/collision model to local z=-102.3, while the raw OSM data is retained. The added slabs, columns, window frames, louvers, pilasters and cornices are separately constructed geometry. The broad front pitched roof is removed in favor of a parapet. Dimensions and bay counts remain approximate; upper corridors are visual only until stairs and elevated floor collision exist. Both ground side corridors are traversable; the central facade remains closed. The separate Blender file is not modified by this Three.js refinement.

### Dewan and entrance foyer
User supplied stage and rear-hall photographs on 7 September 2026 and identified the front central entrance as the way into the dewan. The updated interior includes green assembly flooring, timber stage and proscenium, curtains, upper acoustic panels, a high ceiling and rear gallery inscription. The mirror partition and left/right entry passages follow the user’s recollection; their dimensions and placement are interpretive. Walking across the front doorway transitions to this separate interior scene, and returning through the foyer exits to the campus. Upper floors and the raised stage remain inaccessible.

## Front gate — user photo and location correction
The user identified the gate as being on the right side of the football field. Its model is placed on the east edge of the pitch at approximate local coordinates (77, -150), facing east. Grey fluted piers, stepped lintels, traditional right-to-left lettering and red English lettering follow the supplied photo. Gate leaves are shown open to preserve walkability. Scale and exact position remain interpretive; the existing campus boundary still limits walking outside school grounds.

## Bell silhouette refinement
The latest user-supplied low-angle bell monument photo informed a slimmer three-leg frame, flared crown with ten tall oval loops, lower arches, smaller hanging bronze bell and two broad circular steps. Counts and dimensions are interpreted from the photograph. Existing ringing, swing pivot and proximity controls are preserved.

### Gate position corrected from marked screenshot
The user subsequently circled the front corner on the opposite end of the field. This supersedes the earlier east-side interpretation: gate centre is now approximately (-48, -215), facing the front road (negative Z). Camera destination, walking spawn, pillar collisions and planting clearance move with it.

### Gate driveway and front perimeter
Following the user correction, an asphalt entry apron now joins a drive across the front edge of the field and the existing west-side drive to the frontage. A low gold and pale-green railing surrounds the front edge and both field-side returns, with an opening at the gate. Road width, barrier detail and return endpoints are interpretive.

### Second front gate
The user indicated another entrance at the opposite front corner. A second opening at approximately (66, -215) connects to the front driveway, with concrete piers and open sliding metal leaves. Its simple design is interpretive pending a close-up reference.

### Front-corridor classroom correction
The user identified each front-corridor doorway as a classroom. Seventeen bays now contain connected ground-floor rooms with open doorways, partitions, desks, chairs, boards and lighting. The ground-floor front mass is recessed to local Z=-92.3 to make room for these interiors; the upper mapped mass is retained. Furnishing counts and room dimensions are inferred from the modeled bay spacing, not surveyed.

### Full dewan integrated into campus
The full hall is now physically placed behind the clock-tower entrance at local origin (7, -78), facing the front field. The mapped solid mass is cut away for the foyer and main hall, and campus collision follows the hall walls and furnishings. Entry and exit no longer switch scenes. The mirror reflects the actual front entrance. Interior dimensions, longitudinal placement and foyer remain interpretive; the separate hall overview is retained.

### Discipline Room
The user identified front-corridor Classroom 10 as the Discipline Room. Its doorway is relabelled and its six student desks are replaced by a simple office desk, staff chair, two visitor chairs, filing cabinet and noticeboard. The office furnishings are interpretive. The user also remembers access to the hall and the area behind the front block. In the courtyard screenshot, the user placed the door straight ahead at the back of the left recess, facing the grass. The right-hand wall is continuous. The depth of the recess, the short entry behind the door and the finishes are interpretive.

## Web viewer appearance and navigation refinement — 23 September 2026
The detailed web viewer now uses a rougher, less reflective hall-floor response, subdued plaster/roof environment reflections, small canopy colour variation and a muted ground/horizon treatment. These are presentation choices, not newly verified site details. They do not alter the source Blender file, mapped footprints, tree placement coordinates, collision model or existing ground-floor access limits. The north-up map and destination labels describe this approximate reconstruction; its paths are not a surveyed navigation plan.

## Historical amphitheatre and bell garden — 2 October 2026
See [online courtyard reference review](online/2026-10-02-courtyards.md). An inspected 2006 amphitheatre photo informs a historical study at an explicitly approximate courtyard location. Bell-garden paving and benches are interpretive landscaping. Shared layout inputs are in `data/courtyard-studies.mjs`; the detailed web viewer retains existing mapped footprints and bell interaction.

## Memorial relief — 2 October 2026
A [2025 CC0 photograph](online/2026-10-02-memorial.md) now informs a shallow relief on the hall-facing side of the existing foyer partition. The source image supplies the real inscription; depth, scale and placement remain interpretive. The user-identified mirror on the opposite face, both passages and ground-floor limits are preserved. Only this public CC0 reference is packaged; user photos stay private.

## Bell landscaping correction — 2 October 2026, later photo pass
The [June 2025 bell photograph](online/2026-10-02-bell-landscape.md) supersedes the earlier invented terrace/bench treatment. Added front benches and rectangular paving are removed in favour of approximate curved paving, bare soil and sparse hedges with an open bell approach. Existing bell placement and interaction remain intact. The source caption misleadingly says clock tower; direct image inspection identified the bell.

## Hall courtyard exterior — 2 October 2026
The [hall exterior review](online/2026-10-02-hall-exterior.md) records an inspected 2006 photograph and the removal of generic massing geometry that hid the detailed hall windows. Pale exterior piers, deep reveals and finer frames are fitted to existing openings. The new courtyard-side view is approximate; historical facade details are not asserted to be unchanged today.

## Gate metalwork and plaques — 2 October 2026
A [July 2022 public photograph](online/2026-10-02-gate.md) informs black barred leaves with gold diagonals and the exit-side plaques. The existing open position and user-confirmed approximate placement remain. Signs reflect the photograph, not a claim about current access arrangements.

## Front street context — 2 October 2026
The [street study](online/2026-10-02-front-street.md) adds photo-informed asphalt, pavement edges and drainage outside the gates. Its dimensions and markings are interpretive, stored separately from OSM data. The school walking boundary is unchanged.

## Mature entrance canopy study — 2 October 2026
Two [photo-informed entrance trees](online/2026-10-02-entrance-trees.md) add broad crowns and curved branching around the gate. Species, dimensions and locations are inferred. Trunk collisions share the geometry inputs; the gate, field edge and west drive remain traversable.

## Form 6 covered walkway study — 2 October 2026
A [June 2025 corridor photograph](online/2026-10-02-form6-walkway.md) informs slim dark posts, concrete feet and grey jointed paving. These are fitted to the existing approximate Form 6 corridor; the image does not verify this precise placement. The selectable destination and tour stop are labelled as a study, with shared walking-floor and post-collision inputs.

## Hall roof aerial correction — 2 October 2026
A [supplier aerial photograph](online/2026-10-02-hall-roof.md) shows pale sheet roofing over the hall. The runtime replaces bounded hall clay batches with a pale roof study; dimensions and seams remain inferred. The photograph's capture date and current roof condition are unknown.

## Locker corridor — 2 October 2026
The [June 2025 locker photo](online/2026-10-02-locker-corridor.md) informs a separate unplaced architectural study. Blue lockers, a red heart motif, high louvres and curved canopy brackets are modeled approximately. It is linked from Settings & help; no campus location is asserted.

## Photo date correction — 2 October 2026

June 2025 upload metadata does not verify photo capture dates or current campus condition. See the [G Block evidence and photo date audit](online/2026-10-02-photo-date-audit.md). This qualification applies to earlier June 2025 reference headings.

## Comprehensive building — completed 2022

The replacement is confirmed by opening coverage and photographed in the alumni bulletin. See [evidence and current model gap](online/2026-10-02-comprehensive-building.md). A later aerial comparison supports an interpretive location match; exact replacement footprint and transferred-facility boundaries remain unverified.

## Library reading-room study — 2 October 2026
The [library source assessment](online/2026-10-02-library.md) records the issue 37 page 35 photograph used for a separate reading-room model. Its furniture arrangement and dimensions are approximate; no floor or precise position within the comprehensive building is asserted. Open it through Settings & help. Desktop and 390×844 mobile visual review, zoom/reset and return navigation were subsequently checked after explicit browser approval; see `docs/reviews/2026-10-02-library-study.md`.

## Staircases and toilets — evidence required, 2 October 2026
The user explicitly requested online verification and instructed that these features should not be added if suitable evidence cannot be found. The [research assessment](online/2026-10-02-stairs-toilets.md) found historical toilet references but no adequate current placement/layout evidence or supported staircase configuration. Neither feature was added; do not substitute invented placements under the earlier general approximation policy. The user later identified one staircase, in the front block beside the clock tower. It was added on 24 December 2026 with an interpretive layout; toilets and other staircases remain absent.

## Historical classroom references — 3 October 2026
The [2010 classroom assessment](online/2026-10-03-historical-classrooms.md) records two directly inspected Nick Chan photographs: classroom furnishings/louvres and the 2TA4 door/transom. They support historical detail vocabulary but not current room locations. Existing fans and desks were checked in the generation scripts; no duplicate furnishings or arbitrary room labels were added.

## Gym equipment study — 3 October 2026
The [gym source assessment](online/2026-10-03-gym.md) records the issue 37 page 35 photograph and a new standalone study of its exercise equipment and room finishes. Exact layout and current location remain unconfirmed. Open it from campus Settings & help.

## Comprehensive solar roof — 3 October 2026
The [solar installation assessment](online/2026-10-03-solar-roof.md) combines an April 2023 handover report with directly inspected aerial roof arrays. The model now includes an approximate western roof cover and two panel banks; module layout and construction remain inferred.

## Front passage to bell courtyard — user correction, 3 October 2026
The user identified the opening beside the clock tower in the front classroom block as a route to the bell area. The runtime now cuts a continuous ground-floor opening through the previously inferred rear wall and furnishings, with a matching floor and collision passage. Exact width/alignment remain approximate. Neighbouring walls, existing classroom door routes and upper floors remain intact; this does not implement the separately requested staircase. The new “Passage to bell courtyard” destination exposes the route for review. The supplied screenshot remains outside `public/`.

## Field, frontage and Penang hills — 29 November 2026

The [school’s frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg) informed the eye-level field view, irregular broadleaf crowns, green and straw-coloured turf and streaks of high cloud. The photograph is a visual reference. Leaf forms, weather and lawn condition are artistic interpretations. The [existing Google Maps comparison](online/2026-10-02-comprehensive-building.md) supplies orientation context for the Air Itam site.

The November 2026 turf revision uses an original Blender colour tile with fine clumps and straw-coloured patches. The reference measurement uses a 100 × 64 pixel lawn crop at (540, 574) in the 1024 × 683 school image. Its median RGB is (136, 129, 53). Lawn colour and condition vary with weather and camera exposure. The map links to the school photo from both the field and the frontage. [Matched desktop and phone views](../../docs/reviews/2026-11-30-field-turf.jpg)

The distant landform uses [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), accessed on 29 November 2026, with global terrain data courtesy of the U.S. Geological Survey. The source is [Skadi N05E100](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N05/N05E100.hgt.gz), compressed SHA-256 `4e9da5b4b03ebf3eff41646667e4c8a1a2cddc07ee20905dd5758f5f76cb1c60`. Each row in `data/penang-terrain.csv` starts with a radius in metres followed by 192 bilinearly sampled heights, rounded to metres relative to the campus origin. Bearings begin at north and increase clockwise. The 57 rings cover 0.5–12 km. The innermost 450 m of that band blend into the model’s level surroundings. Terrain colour and haze are illustrative. The mesh provides geographic context outside the walking area.

From the repository root, run `blender -b -P blender/scripts/build_penang_terrain.py` to recreate the web mesh from the checked-in sample. The script also supports refreshing the sample from the source tile. In the explorer, choose **Penang hills from the field** for a west-facing view, or **Clock-tower frontage** for the photo-informed approach.

## Front gallery lighting and entrance joinery — 29 November 2026

The [Blender skill survey and frontage study](online/2026-11-29-blender-skills-frontage.md) records the workflows reviewed, the official school photograph and the lighting and joinery methods applied to the detailed viewer.

## Academic blocks and courtyards — 30 November 2026

The [photo comparison and Blender export notes](online/2026-11-30-academic-courtyards.md) cover both academic wings, Form 6, the amphitheatre, the bell garden and the comprehensive building's internal galleries.

## Whole-school reconstruction and export — 30 November 2026

The [whole-school reference and export notes](online/2026-11-30-whole-school.md) record the remaining elevations, school sports areas, mature planting, lighting bake and Air Itam context.

## Walk-level finishes and front classrooms

The supplied classroom photo shows a projection screen between writing boards, blue moulded chair backs with handholds, and dark desktops on open metal frames. The Blender furniture kit follows those features while reusing the explorer’s existing desk positions. The projected geometry lesson is original illustrative content. The room assignments, lighting, desk dimensions and floor finish are interpretations. The office and the bell passage retain their separate layouts.

The [school frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg) informed the remaining entrance joinery. The promenade slabs and road aggregate are original procedural materials with embedded colour, roughness and normal maps. The [Poly Haven scan credits](../materials/poly-haven/README.md) apply to the academic gallery and classroom floor surfaces. The [matched browser renders](../../docs/reviews/2026-11-30-walk-level-finishes.jpg) show the visual changes from fixed eye-level cameras.

## Tree crowns and the bell-garden floor

The [bell-garden photograph](https://commons.wikimedia.org/wiki/File:Photo_6246609815967221692_y.jpg) shows spreading lateral branches, light through the thinner crown edges and leaf-strewn soil under the trees. The [2022 frontage photo assessment](online/2026-10-13-frontage-trees.md) records the irregular crowns beside the front drive. The explorer now uses forked, tapering limbs, four original compound foliage sprays, and patchy fallen leaflets in the garden. The individual branch shapes, ground cover and leaf forms are artistic approximations. The [before-and-after views](../../docs/reviews/2026-11-30-campus-tree-comparison.jpg) use the same browser cameras and daylight settings.

### Huai Ze Hall gallery and floor, 30 November 2026

The rear-facing hall photograph shows a golden school bell badge above a broad band of green glazing. Raised dark characters below it read 愛吾鍾靈. The fitted Blender gallery uses the proportions in that photograph and original relief geometry informed by the [national-type school’s badge](https://wp.clhs.edu.my/). It retains the existing window rhythm and two door openings. The camera named **Hall gallery · 愛吾鍾靈** looks back from the court. The floor’s changing highlights in the explorer use a small daylight panorama baked in Blender from the hall model. The portable GLB carries the floor’s material and varnish texture; its reflections depend on the viewing application. [Walking-height comparison](../../docs/reviews/2026-11-30-hall-gallery.jpg).

### Walk-up school memories

The classroom, west courtyard and dewan encounters use approximate game locations. The duty list, farewell and recess chit are original writing for the explorer.

- The Chung Ling 75th graduating class’s [student film](https://www.youtube.com/watch?v=ud35g7HcNTs) remembers a classroom duty roster and handwritten graduation wishes.
- Alumnus [Nick Chan’s July 2010 account](https://nickchan.net/back-to-chung-ling-high-school-on-020710/) recalls returning to the canteen for lunch with a friend. Visitors supply their own order.
- The [December 1925 graduating class photograph](https://commons.wikimedia.org/wiki/File:1925dec.jpg) was published in Chung Ling High School Yearbook No. 1 in October 1926. The photographer is unknown. Commons lists the image as public domain in Malaysia and the United States. The explorer serves a resized WebP from this repository.

The [matched tree close-ups](../../docs/reviews/2026-11-30-scanned-trees.jpg) use the same walking-height and crown-level cameras before and after fitting scanned leaves. The [matched garden-floor views](../../docs/reviews/2026-11-30-scanned-soil.jpg) show fine grit and dry leaves around the bell and beneath the courtyard trees. The [bell-garden photograph](https://commons.wikimedia.org/wiki/File:Photo_6246609815967221692_y.jpg) and the [2022 frontage photo assessment](online/2026-10-13-frontage-trees.md) informed the foliage density, roughness and soil colour. The [material source notes](../materials/poly-haven/README.md) identify the example scans.


## School anthem audio

The explorer plays a 52-second instrumental arrangement of the school melody on soft keys. Pitch and phrasing follow the score published by SMJK Chung Ling, Penang. The soundtrack generator synthesizes the performance and accompaniment locally. Run `python3 scripts/render-campus-anthem.py` with NumPy and ffmpeg to rebuild the MP3. [School score](https://wp.clhs.edu.my/校歌/) · [Historical tune, Annie Lisle](https://www.loc.gov/collections/american-sheet-music-1820-to-1860/articles-and-essays/greatest-hits-1820-60-variety-music-cavalcade/1850-to-1860/)

Zombie Escape uses an original 23-second synthesized loop with a low pulse. Run `python3 scripts/render-outbreak-loop.py` with NumPy and ffmpeg to rebuild its MP3.

## Frontage, roofs and neighbourhood, 24 December 2026

The [photo rebuild notes](online/2026-12-24-photo-rebuild.md) list the photographs behind the narrower centre block, hipped academic roofs and white paint. The surrounding homes and trees are illustrative.
