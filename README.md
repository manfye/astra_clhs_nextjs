# Chung Ling · Campus in 3D

An interactive campus and interior architectural study of **Chung Ling High School (SMJK Chung Ling), Air Itam, Penang**, built with Next.js, TypeScript and Three.js.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000. Production: `npm run build && npm start`.

## Explore

- Drag to orbit; right-drag or two-finger drag to pan; scroll/pinch to zoom.
- Focus the canvas and use arrow keys or WASD to pan.
- Select a destination or a school building to focus the camera.
- Switch perspective/plan views, daylight/golden hour, labels and automatic orbit.
- Reset restores the whole-campus view. Fullscreen requires browser support.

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
