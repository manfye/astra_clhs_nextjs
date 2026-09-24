# Campus model, performance and experience review

Reviewed 23 September 2026. Scope: the detailed Blender explorer served at `/`, its source assets and runtime, with the procedural `/classic` implementation considered only as a fallback. No application changes made.

## Verdict

The architectural identity is convincing: the clock frontage, terracotta wings, green dewan and restrained forest-green controls fit the approved direction. It does not resemble a generic dashboard template. Visual weaknesses are the isolated campus against a largely empty ground plane, repetitive planting, uniformly clean facade surfaces, and conspicuous mottled hall-floor highlights. Improve material response and navigation before adding more geometry.

## Audit health

These are review judgments, not automated benchmark or WCAG certification results.

| Dimension | Score / 4 | Evidence |
|---|---:|---|
| Accessibility | 2 | Semantic controls and focus styles exist; walking lacks keyboard look controls and mobile destination loses its accessible name in the observed tree. |
| Performance | 2 | Draco, tree instancing, LOD and cached shadows exist; startup gates on optional assets and idle rendering continues. |
| Responsive design | 2 | Layout fits 390 × 844; lighting overlaps walking help and movement zone is invisible until touched. |
| Theming | 2 | Coherent palette, but CSS and lighting colors are scattered literals. Dark mode is not a requirement. |
| Anti-patterns | 3 | Restrained, campus-first layout; default system typography and repetitive scene elements limit character. |
| **Total** | **11 / 20** | **Acceptable; significant targeted improvements available.** |

Eight findings: **0 P0, 2 P1, 5 P2, 1 P3**. Additional architectural enhancements below are opportunities, not confirmed defects.

## Current asset evidence

Read directly from current GLB JSON chunks and filesystem sizes, rather than relying on older export reports:

| Asset | Bytes | Triangle count |
|---|---:|---:|
| Campus | 25,573,592 | 1,755,252 |
| Kancil | 1,409,700 | 42,080 |
| Student | 1,157,180 | 32,779 |
| Basketball | 2,236,936 | 4,060 |
| Near canopy | 1,642,880 | 14,400 per canopy |
| Medium canopy | 220,144 | 1,920 per canopy |
| Far canopy | 448,560 | 4 per canopy |

Combined GLB payload is **32,688,992 bytes (32.7 MB decimal)**, before runtime scripts and JSON. Campus alone has **608 mesh primitives, 301 materials and 160 images**. These are asset counts, not measured visible draw calls or GPU memory. There are 900 canopy placements. Existing export reports contain older counts and should not be treated as the current runtime baseline.

## Findings, in priority order

### 1. [P1] Keyboard users cannot turn while walking

- Location: `blender/game/campus-walk.mjs:15–18,23`.
- Category: accessibility / experience.
- Evidence: WASD and arrows translate the camera; yaw and pitch change only through pointer movement. The canvas is focusable but has no descriptive accessible name. Walking input is captured at window level, without filtering focused form controls.
- Impact: keyboard-only visitors cannot freely explore beyond the initial heading; future controls risk conflicting with movement shortcuts. This conflicts with the keyboard operability intent of WCAG 2.1.1.
- Recommendation: provide keyboard turn/look controls, label the canvas and connect concise instructions, and scope movement input to the focused viewport. Preserve Escape recovery. Suggested command: `/harden`.

### 2. [P1] Mobile destination selector has no announced name

- Location: `scripts/prepare-blender-web.mjs:16–17`.
- Category: accessibility / responsive design.
- Evidence: the mobile rule sets the associated label to `display:none`; at 390 px the accessibility tree exposes the selected value without the desktop “Explore” name.
- Impact: assistive technology users lack the control's purpose. Relevant standard: WCAG 4.1.2.
- Recommendation: retain a visually hidden label or supply an explicit accessible name independent of its visual label. Suggested command: `/harden`.

### 3. [P2] Optional assets block the first usable view

- Location: `blender/game/campus-preview.html:27–48,64`; `scripts/prepare-blender-web.mjs:16,18`.
- Category: performance / loading experience.
- Evidence: campus, car, all tree LODs, navigation, student and basketball are awaited before starting the renderer and enabling exploration. Several phases run sequentially. A single outer catch makes optional loading failures fail the viewer. Loading shows a static size estimate rather than progress.
- Impact: people wait for content they may never use; a sports or student asset failure can prevent basic campus exploration.
- Recommendation: render an initial overview as soon as core assets are ready; load navigation before enabling walking; defer student and game assets until needed. Add phase/progress feedback, isolated retries and an obvious lightweight option. Then consider spatial campus chunks and simplified aerial geometry. Suggested command: `/optimize`.

### 4. [P2] Continuous work remains when the camera is idle

- Location: `blender/game/campus-preview.html:31,38,62,64`; `blender/game/campus-lighting.mjs:4–7`.
- Category: performance.
- Evidence: continuous animation loop; all 900 tree matrices rewritten and marked for upload every 150 ms even when unchanged; tree batches disable frustum culling. Quality is fixed apart from a coarse-pointer shadow-size choice. Glass proximity checks allocate sphere-centre vectors repeatedly.
- Impact: avoidable CPU/GPU work, with potential battery and heat costs. No FPS, thermal or battery regression has been measured.
- Recommendation: render on demand in idle aerial mode, retaining continuous frames for walking, damping and active animations. Update instance buffers only when membership changes, spatially partition tree batches for culling, and offer Auto/Low/High settings. Profile device frame times before setting performance targets. Preserve current LOD hysteresis and shadow invalidation. Suggested command: `/optimize`.

### 5. [P2] Mobile instructions are obscured; movement is hard to discover

- Location: `scripts/prepare-blender-web.mjs:16–17`; `blender/game/campus-walk.mjs:9–11,20`.
- Category: responsive design / onboarding.
- Evidence: at 390 × 844, the Golden hour button overlaps the walking-help text. The movement region is transparent and the joystick appears only after a pointer-down. Desktop WASD guidance is still prominent at this size.
- Impact: a new touch user may not understand how to move, and some instructions are unreadable.
- Recommendation: place lighting in a compact settings control, reserve safe-area-aware space for help and attribution, and briefly reveal the joystick zone on first walk. Show input-appropriate instructions with a persistent help button. Suggested commands: `/adapt`, `/onboard`.

### 6. [P2] Walking removes destination access and leaves visitors without orientation

- Location: `scripts/prepare-blender-web.mjs:18,20`; `blender/game/campus-preview.html:42–43,53–61`.
- Category: experience.
- Evidence: the destination selector is hidden in walking mode. Exit walk returns to an orbit near the current position; Aerial view resets to the campus. There is no current-location indicator or minimap in the main viewer.
- Impact: visitors must exit walking to jump elsewhere, and the two exit choices have subtly different outcomes.
- Recommendation: keep destinations available with tested safe walking spawn points; add a collapsible north-up map, current heading/location and a clearly named Reset campus view. Offer a short gate → frontage → dewan → bell tour as an optional first visit. Suggested commands: `/onboard`, `/clarify`.

### 7. [P2] Close-up material response weakens realism despite high geometry cost

- Location: `blender/game/campus/campus-game.glb`; lighting setup in `blender/game/campus-preview.html:22–33` and `blender/game/campus-lighting.mjs:6–9`.
- Category: 3D visual quality.
- Evidence: frontage and hall browser views show repeated clean facade surfaces and large cloudy floor highlights. Hall illumination uses four point lights and the scene shares an environment generated from RoomEnvironment. This is an appearance assessment, not a claim that the physical school looks different.
- Impact: extra polygons are not translating into consistent architectural realism at eye level.
- Recommendation: tune floor roughness and texture scale, use subtle contact shading/light baking for static rooms, and harmonize interior/exterior exposure. Consolidate repeated materials and texture atlases where practical. Prioritize the clock tower, entrances, bell and eye-level corridor details; keep distant/context buildings simple. Suggested commands for the lighting/interface portion: `/polish`; geometry/material edits require a separate Blender pass.

### 8. [P3] Packaging and style maintenance are brittle

- Location: `scripts/prepare-blender-web.mjs:14–23`; `README.md` structure/exploration sections.
- Category: theming / maintainability.
- Evidence: production UI is injected through string and regex replacement of a preview HTML file; styling is largely one long string. Several README descriptions still describe the procedural viewer rather than the current root route.
- Impact: routine UI improvements can silently stop applying after source changes; future reviewers may optimize the wrong viewer.
- Recommendation: use an explicit shared viewer template and stylesheet with palette/spacing variables, and document `/` versus `/classic`. Assert packaged control IDs and loading behavior. Suggested commands: `/extract`, `/normalize`.

## Further 3D improvements

1. Refine tree silhouettes and species variation at medium distance; the aerial view currently exposes repeated sparse canopy forms. Retain instancing and LOD rather than restoring full-detail trees everywhere.
2. Add modest ground/context transitions around the campus so the initial view feels less like an isolated display model. Retain visually muted neighboring buildings and source attribution.
3. Add architectural detail only where supported by references. Current photos and OSM establish partial evidence; building heights, roofs, interiors, planting and names must retain their approximation labels.
4. Treat upper-floor exploration as a separate feature requiring stairs, elevated floor collision, safe navigation and regression tests—not simply removing existing restrictions.

## What to preserve

- The recognizable frontage, warm architectural palette and uncluttered campus-first interface.
- OSM attribution and prominent explanation of modeling uncertainty.
- Draco-compressed campus geometry, instanced trees with three detail levels and hysteresis.
- Cached, bounded shadows with explicit invalidation for interactions.
- Ground-floor door openings, wall/furniture collision, anti-tunneling and focus-loss input clearing.
- Local fallback route and keyboard Escape exit.

## Suggested work sequence

1. `/harden` — keyboard camera controls, viewport description, mobile selector naming.
2. `/adapt` — mobile bottom-area overlap and safe-area layout.
3. `/optimize` — first usable render, optional-asset loading, idle rendering and tree-buffer updates.
4. `/onboard` and `/clarify` — visible movement affordance, destination access, orientation and recovery.
5. `/extract` and `/normalize` — explicit viewer template and shared style variables.
6. Reference-led Blender materials/lighting pass, followed by `/polish` for final visual and interaction checks.

These can be run one at a time, together, or in a different order. Re-run `/audit` after fixes.

## Validation and limits

Passed: `npm run typecheck`, `npm run build`, `npm run test:navigation`, `node scripts/check-game-campus-navigation.mjs`, and `node scripts/check-game-lighting.mjs`.

Browser reviewed the local development app on port 3002: aerial overview, frontage, dewan, walking entry and Escape exit, plus 390 × 844 layout. No captured warning/error console entries during initial loading. This is not a complete game interaction audit, WCAG audit, frame-time benchmark, physical mobile-device test or deployment verification. Build success does not typecheck all separately packaged JavaScript runtime behavior. No deployment is configured.
