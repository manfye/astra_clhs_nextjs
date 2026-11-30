# Chung Ling · Campus in 3D

An interactive campus and interior architectural study of **Chung Ling High School (SMJK Chung Ling), Air Itam, Penang**, built with Next.js, TypeScript and Three.js.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000. Production: `npm run build && npm start`.

## Explore

The main `/` route serves the detailed Blender campus in an isolated iframe. `/classic` keeps the earlier procedural explorer as a lightweight fallback; its controls and features differ.

- Choose a destination in aerial **or walking** mode. **Reset view** returns to the whole campus.
- Drag to orbit, scroll/pinch to zoom. Select **Walk around** for ground-floor exploration.
- While the canvas is focused: WASD/arrows move, Q/E turn, R/F look up/down, Enter interacts, Escape exits walking. Touch users move with the visible left pad and drag the scene to look.
- **Campus map** shows approximate footprints, your location and heading. **Take a short tour** visits the gate, frontage, dewan and bell at your pace.
- **Settings & help** contains lighting, Auto/Low/High quality, instructions, model limitations and rendering counters. Auto starts lower on small/coarse-pointer screens and lowers quality after sustained slow active frames.
- Core architecture becomes usable before background trees/car details. The mirror character and basketball asset load near their locations. Failed optional assets have a retry action; the campus remains usable.
- Static aerial views stop rendering after orbit damping settles. Walking and activities retain continuous updates. Tree buffers only update when their detail membership changes, and spatial tree batches support frustum culling.

## Main viewer source

- `blender/game/campus-preview.html` and `campus-viewer.css`: shared production/preview interface and style tokens.
- `blender/game/campus-viewer.mjs`: loading, camera destinations, map, tour, quality and render scheduling.
- `campus-walk.mjs`, `campus-destinations.mjs`: keyboard/touch walking and validated starts.
- `campus-appearance.mjs`, `campus-vegetation.mjs`, `campus-lighting.mjs`: appearance and rendering optimizations, separate from controls.
- `scripts/prepare-blender-web.mjs`: copies the shared template, modules, styles and source assets to ignored `public/campus`; only import-map URLs change.
- The `src/components` files documented below belong to `/classic` and the original procedural/export pipeline.

Run `npm run test:viewer` for destination, keyboard, focus, tree-buffer and optional-loading regression checks, alongside navigation checks, typecheck and build. Appearance refinements apply to the web viewer; the source `.blend` and mapped footprints remain unchanged. Interiors and planting remain approximate, and upper storeys remain inaccessible.

## Model and evidence

`data/osm-campus.json` is the raw OpenStreetMap/Overpass response retrieved 2026-09-07. `scripts/prepare-campus.mjs` projects its coordinates into local metres at 5.4032 N, 100.2952 E and writes `src/components/campus-data.json`. Run `node scripts/prepare-campus.mjs` to regenerate it. Coordinates use x=east and z=south.

The school boundary is OSM way **165209027**. Ten building footprints have bounding-box centres inside that boundary. Nearby structures provide muted context and are not asserted to belong to the public school. This centroid-based selection may need manual correction for future boundary changes. Original geographic outlines are preserved. Explicitly mapped storey counts are used; other heights are estimates.

Source map: https://www.openstreetmap.org/way/165209027

User-provided drone references:
- https://www.youtube.com/watch?v=wZRuvPmXPZk — opening aerial frame visually inspected; white/pale walls, terracotta pitched roofs, connected wings and courtyard planting informed the architectural palette. Video listed as ten years old when inspected; it is not proof of the current campus condition.
- https://www.youtube.com/watch?v=HtOKhpxznxc — retained for further detailed reference review; not used as verified geometric evidence.

**Accuracy:** This is a first exterior reconstruction, not a surveyed digital twin. Roof sections, façades, glazing, paths, landscaping, field markings and unmapped heights are illustrative. Two standalone photo-inspired interior studies are modeled: a classroom and an examination hall. They are not georeferenced to specific rooms in the campus footprints. Destination names describe areas rather than asserting official block names. Completing a faithful as-built reconstruction requires a current annotated campus plan and elevation/reference views; drone references alone have not established exact dimensions or all details.

Map data © OpenStreetMap contributors, available under ODbL: https://www.openstreetmap.org/copyright . Preserve attribution when redistributing derived geometry.

## Structure

- `src/components/scene.ts` — procedural geometry, cameras, controls, lighting, picking and GPU cleanup.
- `src/components/CampusExplorer.tsx` — accessible interface and viewer state.
- `src/app/globals.css` — responsive presentation and reduced-motion behavior.
- `.impeccable.md` — approved realistic campus-explorer design direction.
- `AGENTS.md` — repository instructions.

## Validation

`npm run typecheck` and `npm run build`. Browser review covers actual WebGL rendering and interaction. No deployment or physical-device verification is implied.

## Photo-inspired interiors and bell

Choose **Inside a classroom**, **Inside the school hall**, or **The iconic bell** in the campus menu. In the interiors, drag to look and use WASD/arrow keys or the on-screen touch controls to walk. **Room overview** removes the ceiling and near wall for an orbitable cutaway. **Campus** returns to the exterior. Furniture and wall bounds prevent walking through modeled obstacles.

`src/components/interiors.ts` builds the photo-inspired rooms, desks, chairs, window curtains, hall inscription and bell sculpture. `data/references/README.md` records visual evidence and assumptions. The user-provided photographs remain local reference files and are not served in the web app.

## Connected first-person campus

Select **Walk around school** to enter the same exterior scene at eye level. Hold WASD or arrow keys to move, hold Shift to move faster, and drag to look. The touch arrows support both tapping and holding. The location selector provides safe starting points at both corridors, the bell courtyard, and the playing field. **Aerial view** exits walking mode.

Both long academic wings (OSM 276946661 and 276946663) now replace their solid ground-floor volumes with five furnished classrooms each, opening into covered corridors. You can walk directly from the grounds through their door openings without changing scenes. Doors are modeled in the open position. Upper floors have balcony slabs, rails, columns and window frames, but no stair navigation or accessible rooms yet. Other building interiors, including the hall's exact campus connection, remain future work. The existing standalone classroom/hall study views are retained.

Ground-room partitions use approximate 10 × 12 m modules inside the mapped wings. Wall alignment, door locations, room labels and fixtures are interpretive, not surveyed. Ground-floor furniture, walls, columns, tree trunks, benches, the bell base, other solid buildings and the campus perimeter block walking. No jumping, stairs, gravity simulation, avatar animation, NPCs or quests are implemented. The player currently uses an eye-height camera with a horizontal collision radius; this is the movement foundation for a future character.

`navigation.ts` contains collision and movement logic; `walkable-campus.ts` builds the connected architecture; `batch-static.ts` batches static meshes while retaining building picking and instanced planting. The simulation substeps movement to prevent tunneling and clears held input on focus loss.

Run `npm run test:navigation` (Node 22.6+ with TypeScript stripping; verified with Node 24), `npm run typecheck`, and `npm run build`. The navigation checks cover every ground-floor doorway in both directions, wall blocking, sliding, long-step anti-tunneling, campus boundaries and reset locations. They test the navigation geometry; browser checks additionally verify actual scene rendering and interaction.

## Online-photo detail pass — 7 September 2026

The [source review](data/references/online/source-index.md) records inspected photographs, dates, limitations and model changes. The official school façade image informed the new clock tower, vertical school name, green glazing, columns, entrance grille and frontage. A dated 2020 campus photo collection informed the open steel canopy and basketball details; this does not confirm that the historic court layout remains current.

**Walk around school → Clock-tower frontage / Covered basketball courts** starts at these areas. The southern court's former solid roof volume has been replaced by open geometry, so it is traversable. New columns, tower walls and hoop posts have collision boundaries. The clock is decorative and shows a fixed time. Existing classroom interiors and upper-floor limitations remain unchanged.

Static architecture remains batched. Procedural surface grain, branched tree canopies and a smaller shadow area around the player add close-range detail. No copyrighted source photos are shipped as application textures. Precise room plans, stairs and full present-day campus coverage still require better reference material.

### Penalty kicks
Choose **Front playing field → Play penalty kicks**, or start the game from the walking view. Aim horizontally, set height and power, then kick. Five shots per round against an animated human goalkeeper; the score distinguishes goals, saves, wide and high shots. Replay resets the round; Back to field restores walking. This is a single-player arcade mini-game with a computer-controlled goalkeeper and simplified flight/save rules. Run `npm run test:penalty` for the shot-rule checks.

### Three-point shootout
At the covered courts, choose **Play three-point shootout** or walk near the marked shooting spot and press **E**. The walking-location menu includes **Three-point spot**. Adjust aim and power, then shoot: five attempts, three points per basket, replay and return to court. This single-player arcade game evaluates the descending ball at the existing rim; misses report short, strong or off-target. Run `npm run test:basketball` for scoring and trajectory checks.

## Lossless asset and navigation optimization

The build selects hash-verified lossless web derivatives from `blender/web-assets`; original GLBs remain under `blender/game`. The campus derivative is 18.59 MB versus 25.57 MB, and the 20 runtime GLBs total 29.96 MB versus 40.09 MB. Texture pixels, dimensions, geometry, animation and source IDs are preserved. Missing, stale or corrupt derivatives fall back to the current source assets.

Use `npm run optimize:assets` to regenerate (optional authoring dependencies: Pillow and `cwebp`), and `npm run test:performance` to validate assets and benchmark navigation. Production builds do not invoke the encoder. The ground-navigation grid narrows candidate obstacles before applying the same exact collision tests; collision data is unchanged. Diagnostics publish at most four times per second during continuous rendering, with a final snapshot when rendering becomes idle.

Walking mode now sleeps when the visitor is stationary, waking on keyboard/touch/look input and asynchronous loads. Bell animation finishes even after leaving walking; the visible mirror and active games retain their animation loop. Low detail uses a 256 × 256, non-multisampled reflection target and refreshes stationary reflections at up to 30 Hz; camera movement forces an immediate update. High detail retains the 512 × 512, four-sample target and updates on every rendered frame. `test:viewer` covers these wake/sleep and reflection-budget regressions.


## Portable school model

The [compressed whole-school GLB](blender/exports/chung-ling-school.glb) includes the assembled exterior, courtyards, connected ground-floor rooms and embedded textures. In the detailed explorer, open **Settings & help → Download the school model (GLB)**. Use `npm run export:school` to rebuild it. The [library](blender/exports/studies/library.glb), [gym](blender/exports/studies/gym.glb) and [locker corridor](blender/exports/studies/locker-corridor.glb) are freestanding photo studies.

[Blender render](docs/reviews/2026-11-30-school-model.jpg) · [Roofs, walkways and trees before and after](docs/reviews/2026-11-30-campus-roofs-walkways-trees.jpg) · [Photographic references](data/references/online/2026-11-30-roofs-walkways-trees.md) · [Earlier campus comparisons](docs/reviews/2026-11-30-school-comparison.jpg) · [References, compression and reproduction](data/references/online/2026-11-30-whole-school.md)


## Scanned finishes and Zombie FPS

Painted galleries, sheltered concrete, classroom plaster, annex hoods and sills use real surface scans with separate colour, normal and roughness maps. The downloadable school GLB includes those maps. [Material sources](data/materials/poly-haven/README.md) · [Walking-height comparison](docs/reviews/2026-11-30-gallery-surface-scans.jpg)

Select **Zombie escape** in the explorer toolbar to play at your current campus location. Follow the amber signals to rescue three survivors. Press **Space** or tap **Ring bell** to freeze the spores for three seconds. Each rescue restores the bell as the horde picks up speed. Reach the green beacon and spend two seconds inside its ring to evacuate. The game saves your fastest finish in this browser.

Open **Menu → Play Zombie FPS** to enter Spore Basin. Move with WASD, look with the mouse or arrow keys, and fire with click or Space. On touchscreens, use the movement pad, swipe to aim and tap Pulse. Clear three waves to win. Escape pauses the game. Exiting returns to the previous campus destination. The fictional arena and its compressed Blender character load when selected.

With a local preview running, `npm run test:zombie` exercises entry, mouse and touch firing, pause, resume and returning to campus. Set `CAMPUS_TEST_URL` when using a port other than 3000.

## Campus guest notes

Press **N** or choose **Menu → Notes at this spot** to read nearby memories or pin one at the walking position. From an overview, this enters walking at the selected destination. Select **Show spot** on a note to mark its saved position in the scene. Text is limited to 300 characters. The name and four-digit batch year are optional. The server records the date, validates the campus coordinates and saves the ground height and nearest landmark.

Visitors can pin three notes per anonymous browser session, shared across tabs and reloads. New notes occupy three create-only slots under `guest-notes/v2/` in private Vercel Blob storage. Landmark entries under `memories/v1/` index those notes and retain earlier posts. Configure the store's read/write token as the **server-only** environment variable `CAMPUS_NOTES_BLOB_READ_WRITE_TOKEN` for the target project. Each landmark page loads on demand, up to twelve notes at a time. To hide a note, remove its landmark entry in the store dashboard. Cached listings can take up to 30 seconds to refresh. With a production build available, `npm run test:notes` exercises two guest sessions and the real API handler against a local Blob fixture.
