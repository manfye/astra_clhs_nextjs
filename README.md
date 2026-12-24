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
- Drag to orbit, scroll/pinch to zoom. Select **Walk around** to explore the ground floor and the front block's upper corridors.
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
- `scripts/prepare-blender-web.mjs` bundles the viewer, packages verified web assets and publishes the Three.js add-ons used by the viewer, studies and offline exporter to `public/campus`.
- The `src/components` files documented below belong to `/classic` and the original procedural/export pipeline.

Run `npm run test:viewer` for destination, keyboard, focus, tree-buffer and optional-loading regression checks, alongside navigation checks, typecheck and build. Appearance refinements apply to the web viewer; the source `.blend` and mapped footprints remain unchanged. Interiors and planting remain approximate, and upper storeys are closed except the front block's west corridors.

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

### Front staircase

Choose **Front staircase** or **First-floor corridor**, then **Walk around**. The stairs beside the clock tower climb two storeys to the west upper corridors of the front block. The user identified the location, right of the tower seen from the field; the flights, doorways and all dimensions are interpretive. Upper classrooms are shut. Zombie escape uses these stairs too. Campus notes and memories stay on the ground floor.

`data/front-stair-study.mjs` holds the dimensions and walkable surfaces, and `npm run build:frontage` builds the geometry. A visitor carries a floor height, so corridors can overlap in plan.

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

The main explorer opens with the architecture, colours and navigation. The loading screen stays in place until the first campus frame, then background details begin loading. The generated overview GLB and its deferred surface normals use content-addressed URLs that production browsers can cache across visits. The asset registry lists both derivatives alongside the complete source GLB. The performance suite reassembles and compares every source buffer. The standalone download embeds the full-resolution textures.

Use `npm run optimize:assets` to regenerate (optional authoring dependencies: Pillow and `cwebp`), and `npm run test:performance` to validate assets and benchmark navigation. Production builds do not invoke the encoder. The ground-navigation grid narrows candidate obstacles before applying the same exact collision tests; collision data is unchanged. Diagnostics publish at most four times per second during continuous rendering, with a final snapshot when rendering becomes idle.

Walking mode now sleeps when the visitor is stationary, waking on keyboard/touch/look input and asynchronous loads. Bell animation finishes even after leaving walking; the visible mirror and active games retain their animation loop. Low detail uses a 256 × 256, non-multisampled reflection target and refreshes stationary reflections at up to 30 Hz; camera movement forces an immediate update. High detail retains the 512 × 512, four-sample target and updates on every rendered frame. `test:viewer` covers these wake/sleep and reflection-budget regressions.


## Portable school model

The [compressed whole-school GLB](blender/exports/chung-ling-school.glb) includes the assembled exterior, courtyards, connected ground-floor rooms and embedded textures. In the detailed explorer, open **Settings & help → Download the school model (GLB)**. Use `npm run export:school` to rebuild it. The [library](blender/exports/studies/library.glb), [gym](blender/exports/studies/gym.glb) and [locker corridor](blender/exports/studies/locker-corridor.glb) are freestanding photo studies. Opening a study from the campus menu keeps a return link to the current camera position and walking direction. In landscape on a small phone, the room guide scrolls beside the model.

[Blender render](docs/reviews/2026-11-30-school-model.jpg) · [Roofs, walkways and trees before and after](docs/reviews/2026-11-30-campus-roofs-walkways-trees.jpg) · [Photographic references](data/references/online/2026-11-30-roofs-walkways-trees.md) · [Earlier campus comparisons](docs/reviews/2026-11-30-school-comparison.jpg) · [References, compression and reproduction](data/references/online/2026-11-30-whole-school.md)


## Scanned finishes and campus zombie escape

Painted galleries, sheltered concrete, classroom plaster, annex hoods and sills use real surface scans with separate colour, normal and roughness maps. The downloadable school GLB includes those maps. [Material sources](data/materials/poly-haven/README.md) · [Walking-height comparison](docs/reviews/2026-11-30-gallery-surface-scans.jpg)

Select **Zombie escape** in the explorer toolbar to start a first-person shooter in and around the school buildings. The campus view stays in place until you press **Start escape**. Rounds then open where you are walking, or at the chosen destination. Distant places use the front entrance. Rescue three survivors, one each in a front classroom, a side-wing classroom and an upper corridor of the front block, then hold the school hall for 20 seconds while help arrives. The marker follows a walkable route through doors and up the front staircase. Two invented energy weapons are carried: a pulse rifle and a scatter blaster. Headshots deal extra damage, quick kills multiply the score, and health returns after five seconds without a hit. Each rescue restores health, ammunition and the bell, and brings runners and brutes into the horde. Glowing crates hold more ammunition.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move, sprint | WASD, Shift | Left pad, pushed further to sprint |
| Look | Mouse | Drag the scene |
| Fire | Left button or Enter | Hold **Fire**, slide it to steer |
| Aim | Right button, or C to toggle | **Aim** |
| Reload, bash | R, V | **Reload**, **Bash** |
| Switch weapon | 1, 2 or wheel | **Swap** |
| Stun the horde for three seconds | Space | **Ring bell** |
| Pause | Escape | **Pause** |

The rules are in `outbreak-rules.mjs`, route finding in `outbreak-paths.mjs`, the undead in `outbreak-horde.mjs` and the weapons in `outbreak-arms.mjs`, all under `blender/game`. The figures and weapons are original geometry built in code. Room positions come from `outbreak-places.mjs` and follow the approximate campus layout. `outbreak-walls.mjs` indexes the building's surfaces, so walls, desks and ceilings stop shots. The best score is kept in the browser.

Some embedded browsers refuse to capture the mouse. The view then follows the mouse directly, and holding it near an edge keeps turning. If a browser releases a captured mouse, the game pauses. Choose **Resume** to continue, and click the scene if the mouse is not captured again. **Leave game** returns you to your previous campus view.

With a local preview running, `npm run test:zombie` plays full rounds with a bot from every destination, then checks firing, reloading, aiming, the bell, pausing, touch controls and returning to exploration. Set `CAMPUS_TEST_URL` when using a port other than 3000.

## Graphics review

Run `npm run test:graphics` against a local preview. Set `CAMPUS_TEST_URL` to its origin and optionally `CAMPUS_REVIEW_DIR` to an output directory. The check opens the homepage and saves eighteen destination screenshots, two walking views at the front gate, and a JSON report with the WebGL backend and drawing-buffer dimensions. The views cover the academic roofs, both academic courtyards, front classroom, Form 6 walkway, bell garden, Huai Ze Hall gallery, clock-tower frontage and front gate. Compare the same camera, daylight, browser version, GPU backend and viewport across revisions. Desktop uses 1000 × 680 at High. The touch viewport uses 390 × 844 at Low. [Visual comparison guidance](https://playwright.dev/docs/test-snapshots)

| Check | Acceptance criterion for these views |
| --- | --- |
| Metal roofing | In the fixed desktop aerial frame the unobstructed roof patch at (600, 515), 40 × 25 pixels, has a luminance standard deviation below 7 on an 8-bit scale. Inspect its seam direction, silhouette and tower shadow against the roof reference as well. |
| Scene visibility | The central crop in each frame has at least 16 levels between its 5th and 95th luminance percentiles. This catches blank renders. Check the façade openings, foliage gaps and classroom board visually at both sizes. |
| Huai Ze Hall gallery | In the fixed gallery view, the pane sample is dark green on phone and desktop. Gold should cover 10–40% of the badge crop so its silhouette reads above the glazing. [Matched hall views](docs/reviews/2026-11-30-hall-gallery.jpg). |
| Front classroom | The classroom reference shows dark laminate against pale stationery and clothing. In the fixed phone view the desk patch should read at 30–55% of the adjacent white page's median screen luminance. This is a visual regression band for daylight. The settled Low view should submit at most 1.9 million triangles. [Classroom comparison](docs/reviews/2026-11-30-classroom-pass.jpg) |
| Bell garden | From the saved eye-level view, gold occupies 13–40% of the crown crop, leaving visible sky between its loops. The fixed desktop stone sample has median green of 105–165 and at least 16 levels between red and blue. The ground crop beside the left trunk retains 5–45% green. Entering the walk from this view must put the visitor within ringing range on desktop and phone. [Bell comparison](docs/reviews/2026-11-30-bell-landmark.jpg) · [Garden floor study](docs/reviews/2026-11-30-bell-ground.jpg) |
| Academic courtyards | In the fixed phone view, green pixels occupy less than 40% of the west gallery crop (330 × 200 pixels starting at 30, 380). Review the east view for legible gallery openings, brick joints and a visible paved foreground. The campus map links to the public reference for the current place. [Courtyard comparison](docs/reviews/2026-11-30-academic-framing.jpg) |
| Form 6 walkway | The fittings should span the corridor. In the fixed phone view, a 16 × 16 pixel patch of shaded paving at (187, 684) should have median RGB channels between 40 and 105, with at most 18 levels separating them. This allows daylight shade while catching a heavy colour cast. [Walkway comparison](docs/reviews/2026-11-30-form6-corridor.jpg) |
| Clock-tower frontage | From the field in the fixed desktop view, the clock centre should be at least 45 luminance levels brighter than its bezel. The first school-name character should span 10–17 pixels against a dial about 20 pixels across. The upper frontage panes should retain their green tint. High detail should submit at most 3.3 million triangles at this distance. Check the four characters, hands and glass against the official frontage photo. [Clock-tower comparison](docs/reviews/2026-11-30-clock-inscription.jpg) |
| Football turf | Compare the foreground in the fixed clock-tower view with the lawn in the official frontage photo. Fine contrast is the RMS luminance difference from a 5 × 5 pixel local mean. The reference patch measures 9.3 levels on an 8-bit scale. Accept 5–13 in the desktop and phone crops. Also check for visible tiling and speckling at field level. [Field comparison](docs/reviews/2026-11-30-field-turf.jpg) |
| Front street and walking arrival | In the fixed desktop daylight view, check the weathered road against the July 2022 gate photo. The 45 × 20 pixel road patch at (450, 556) should have median green between 105 and 170, with red at least as bright as green, green at least as bright as blue, and 6–42 levels between red and blue. Both ways of entering the gate walk must face the clock tower. [Gate comparison](docs/reviews/2026-11-30-gate-arrival.jpg) |
| Front gate planting | Two fixed phone crops straddle the outer crowns against the sky. Green pixels should cover 60–95% of each crop so the branches still frame the entrance and leave visible canopy gaps. After visiting the Form 6 walkway, returning to the gate on Low must stay below 3 million triangles. |
| Controls | Each primary control fits on screen and measures at least 44 × 44 CSS pixels. The selected destination's full caption must fit inside the picker on both screens. The walking benchmark must record new rendered frames and a change in heading (keyboard) or position (touch joystick). Rotation through 844 × 390, 568 × 320 and 320 × 568 must preserve the walking pose, fit the campus boundary and keep the map’s reference link visible. [Phone map comparison](docs/reviews/2026-11-30-phone-map.jpg) |
| Rendering cost | Compare triangles and draw calls for the same view and shadow pass. Review physical-device frame times separately when claiming smoother interaction. The script also records median and 95th-percentile frame intervals during 45 animation-frame intervals with movement input. Set `CAMPUS_FRAME_BUDGET_MS` for a calibrated test machine. A physical-device target for 30 fps is a p95 interval of 33.3 ms or less. |

In the 390 × 844 daylight comparison, per-tree visibility bounds and smaller canopy cells reduced submitted triangles from 1,108,551 to 759,111 in the west courtyard, from 2,369,352 to 1,978,440 in the classroom, and from 1,208,999 to 956,327 along the Form 6 walkway. The current Low budgets for these three views are 900,000, 1,900,000 and 900,000 respectively. Smaller batches can add draw calls. Across six matched views at each quality setting, more than 99.9% of screenshot pixels were identical in every pair.

The distant Blender crown keeps all 128 compound leaf sprays and uses two curved sections per spray. The fixed Low Form 6 view went from 956,327 to 841,127 submitted triangles, and the Low front classroom from 1,956,936 to 1,799,496. The browser check also walks through all six tour stops by keyboard, ends a tour early, and checks that closing the walking map restores movement.

The parked Kancil uses refractive glass for nearby High views and simple tinted glass on Low or from a distance. On the same tour, this reduced the Low front gate from 6,121,054 triangles and 1,660 draw calls to 3,065,235 and 835. In the bell garden, triangles fell from 4,010,820 to 2,010,203 on Low. In each of the fourteen matched captures, fewer than 0.02% of pixels changed by more than two levels in any 8-bit colour channel.

The roof patch threshold is specific to this camera, material and lighting. Recheck the reference before updating it after an intentional layout or lighting change. The example comparison shows the November 2026 roof and courtyard pass. [Matched render crops](docs/reviews/2026-11-30-graphics-pass.jpg) · [Campus photo reference notes](data/references/online/2026-11-30-roofs-walkways-trees.md) · [Chrome frame timing tools](https://developer.chrome.com/docs/devtools/performance/reference)

## Opening flight and chalkboard

A plain visit glides from above the town to the school front in under five seconds (`blender/game/campus-arrival.mjs`). Any drag, scroll or key hands over the camera. Shared links and chosen places open directly, and reduced-motion visitors start at the school front. The flight waits up to 2.5 seconds for the surrounding town to load.

The classroom duty board (`campus-chalkboard.mjs`) keeps its chalk in a bitmap. The duster smears and lifts it over several passes. A tap or Enter wipes a whole line for keyboard and touch visitors.

## Lean campus model

Visitors download `blender/web-assets/campus/campus-lean.glb`, built from the complete campus by `npm run build:lean`. It leaves out pieces that the viewer always cuts away before the first view, such as roof tiles under the newer roofs. After changing those cuts, run `npm run record:cuts` against a local server and then `npm run build:lean`; `npm run test:graphics` fails if the two no longer agree. It joins duplicate corners, simplifies small rounded objects within 2 to 6 mm, halves the loose leaves in the planters and removes slivers scattered over the field. Packaging uses it only while its recorded hash matches the complete model. `FULL_CAMPUS=1 npm run prepare:campus` packages the complete model for comparison.

`campus-grass.mjs` draws short grass near a visitor on the front field at high detail. The planting is illustrative.

## Drawing less inside the hall

From inside the school hall, walls hide most of the campus. `npm run build:hall-sight` (with the site running) draws every object from a grid of standing points and writes the names of those never seen to `campus-hall-hidden.mjs`. The viewer skips them while someone stands in the hall. Run it again after changing the hall, its doors or the campus model.

## Merits and upgrades

Zombie escape runs on one loop: fight, earn merits, upgrade, fight harder. Kills, headshots, rescues and cleared waves give merits, shown as gold stars that fly to the player. A full bar gives one of three upgrade cards for the rest of the round (`E`, or the button on a phone). Every upgrade also makes new zombies tougher. All merits are saved in the browser and buy lasting upgrades in the locker, on the briefing and result screens. Each win opens the next of five threat levels, with a tougher horde and more merits. Rules are in `outbreak-upgrades.mjs`; nothing is sent to a server.

## Student model

`node scripts/build-student.mjs` sculpts the uniformed student as smooth solids, with shading in its vertex colours, and writes `student-game.glb`. It needs no Blender. The skeleton and idle movement come from the previous file. Run `npm run optimize:assets` afterwards. The figure is generic and not a likeness of anyone.

## Weapon models

`node scripts/build-weapons.mjs` sculpts the five weapons and the gloved hands and writes `blender/game/weapons/weapons.glb`. It needs no Blender. Run `npm run optimize:assets` afterwards. They are original sci-fi designs, not real firearms.

Moving parts (magazine, pump, spinning barrels) and glowing cells are separate pieces, named after the weapon. A vertex colour's fourth number says how metallic that spot is. The simple shapes in `outbreak-arms.mjs` stand in until the file arrives, and stay if it fails to load. Sight heights and muzzle positions there must match the sculpted shapes.

## Zombie model

`node scripts/build-zombie.mjs` sculpts the zombies' body parts the same way and writes `blender/game/zombie/zombie-parts.glb`. It needs no Blender. Run `npm run optimize:assets` afterwards. Both scripts share `scripts/sculpt.mjs`.

One zombie is about 23,000 triangles, or 8,400 in the lighter copy used on phones. Each part sits in the frame of its own joint, and `outbreak-horde.mjs` draws one batch per part. The simple shapes in that file stand in until the sculpted parts arrive, and stay if they fail to load. Clothes colours are chosen per zombie: the fourth number of a vertex colour marks shirt (0), trousers (0.5) or neither (1), and the game multiplies the first two by that zombie's colours.

## Breakable furniture and rounds

`outbreak-breakables.mjs` lets desks, chairs, teacher tables and entrance planters shatter during Zombie escape. Breaking one hides only its own triangles, clears its collision and lets shots through. Everything returns when a round restarts or ends. The briefing prepares routes, shot surfaces and materials, so starting a round does not freeze the page. Rounds have three difficulty levels, and each survivor gives a lasting benefit.

After the third rescue, a beacon lights up in the school hall. Reaching it starts five defence waves (`waveRule` in `outbreak-rules.mjs`), with one weapon to choose before each and a Titan in the last. Hall defence can also be started from the briefing, where the waves never end. Raiders head for the beacon unless the player is close. `outbreak-gear.mjs` holds loose weapons, gas canisters and projectiles. Weapon drops appear about once a minute. Sounds in the round are panned to their side, fade with distance and are duller from behind (`cueAt`). Shooting the courtyard bell rings it and freezes the horde for four seconds, at most every 25 seconds.

## Smooth walking

`blender/game/campus-warm.mjs` prepares newly loaded surfaces in small background slices. Without it, the first look into the mirror foyer froze the page for over a second. The live reflection waits until its own versions are ready. With a local preview running, `npm run test:walk` plans a route of about 13.5 km over every reachable place, including the upper corridors, and walks it in the real viewer. It fails on any pause over 150 ms, browser error or place a visitor gets stuck.

## Photos, spot links and score cards

**Photo** (or **P**) opens photo mode with portrait, story and wide frames, zoom and a lighting switch. Pictures are drawn on the visitor's device and leave it only when they save or share them. Every picture keeps the OpenStreetMap credit.

**Share spot** makes a link such as `/#walk=bell-view,-37.4,1.68,-73.8,60,10`: place, eye position in metres, heading and tilt in degrees. Overhead views use `#view=`. After a Zombie escape round, **Share score** makes a score card and a `/#beat=4200,2008` link that opens the game with that score and batch year to beat. Scores in links are not verified. There is no server, account or online leaderboard. The last batch year is remembered in browser storage.

`blender/game/campus-share-link.mjs` reads and writes links, and `campus-share.mjs` draws pictures and runs the controls. With a local preview running, `npm run test:share` checks both on desktop and phone-sized pages.

## Campus guest notes

Press **N** or choose **Menu → Notes at this spot** to read nearby memories or pin one at the walking position. To pin a slip on a wall, face it from within three metres, choose **Choose wall spot**, then tap or click the patch you want. Pressing Enter selects the centre of the view. **Use floor** switches the draft back before posting. From an overview, this enters walking at the selected destination. Select **Show spot** to open the campus map. A rust-coloured ring marks the note, the green arrow shows your position, and the caption gives the distance as you walk. The paper marker is also visible in the scene. [Phone map comparison](docs/reviews/2026-11-30-note-map.jpg)

Opening Notes from the menu starts at the heading for reading. During a visit, closing Notes keeps unfinished text, name and batch year in the current page. Reopening Notes within one metre of the same spot restores the draft at its original coordinates. Reloading the page clears unpublished drafts. The N shortcut focuses the message field while the visitor can still post. Text is limited to 300 characters. The name and four-digit batch year are optional. The server records the date and nearest landmark. Floor notes use the ground height. Wall notes retain the selected point and outward direction so the fold faces the reader.

Visitors can pin three notes per anonymous browser session, shared across tabs and reloads. New notes occupy three create-only slots under `guest-notes/v2/` in private Vercel Blob storage. Landmark entries under `memories/v1/` index those notes and retain earlier posts. Configure the store's read/write token as the **server-only** environment variable `CAMPUS_NOTES_BLOB_READ_WRITE_TOKEN` for the target project. Each landmark page loads on demand, up to twelve notes at a time. If the allowance check fails, visitors can retry it in the open form and keep their draft. Notes pinned to the front wall before the December 2026 rebuild are shown on the new piers (`shownNote` in `note-wall-anchor.mjs`). Their saved data is unchanged. To hide a note, remove its landmark entry in the store dashboard. Cached listings can take up to 30 seconds to refresh. With a production build available, `npm run test:notes` exercises two guest sessions and the real API handler against a local Blob fixture.
