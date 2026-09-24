# Campus explorer improvements — 23 September 2026

## Implemented

| Audit finding | Change |
|---|---|
| Keyboard walking could not turn | Q/E turn, R/F look, WASD/arrows move; input is scoped to the focused canvas and cleared on blur. Enter activates nearby interactions. Fixed Euler-order conversion when entering walking. |
| Mobile destination had no accessible name | Persistent visually hidden label names the selector at every viewport size; canvas has an accessible description and linked instructions. |
| Optional models blocked startup | Core architecture renders before background trees/car enrichment. Mirror character and basketball load near their destinations. Optional failures preserve exploration and expose an explicit retry. Retry requests are deduplicated; failed nearby assets do not retry automatically. |
| Idle rendering and redundant tree uploads | Demand-driven aerial rendering; continuous updates for walking, damping and activities. Spatially divided tree instances retain culling and only upload changed LOD membership. Cached glazing bounds avoid repeated transforms. Auto/Low/High controls adjust resolution, shadows and tree/glass detail; Auto lowers quality after sustained slow active frames. |
| Mobile instructions overlapped controls | Lighting is in Settings & help; a visible movement pad, input-specific help and separate activity prompts reserve distinct bottom areas. Mobile disclosures leave the destination controls accessible. |
| Walking lacked orientation and destinations | Destination switching remains available during walking, with nine validated safe starts. A north-up map shows location and heading. Reset view and a four-stop, visitor-paced tour provide recovery and orientation. |
| Material/lighting inconsistencies | Rougher hall-floor response, reduced plaster/roof environment reflections, gentler hall point lights, small instanced canopy colour variation, and a muted horizon/ground treatment. |
| Brittle packaging | Shared HTML, styles and explicit runtime modules replace UI string/regex injection. Packaging changes import-map asset URLs only and checks expected controls and imported local modules. README distinguishes the detailed root viewer from `/classic`. |

The 3D refinements are applied by the web renderer. Source `.blend` files, mapped footprints, room geometry and collision data were not altered. No unsupported architectural detail or upper-floor access was added. OSM attribution and approximate-model notes remain visible. The original GLB payload sizes have not shrunk: this pass changes when optional models load and how the scene is rendered, rather than claiming a smaller campus export.

## Verification

- `npm run typecheck`, `npm run build`, `npm run test:navigation`, `npm run test:viewer` passed.
- Detailed campus navigation, lighting, penalty and basketball check scripts passed.
- New regression checks exercise safe destination starts, keyboard yaw/pitch and movement, focused-control isolation, blur release, invalid starts, Escape, culling-enabled tree batches, unchanged tree buffers, and optional-resource failure/retry/deduplication.
- Production build served locally at `http://127.0.0.1:3003` and inspected in the browser, including 390 × 844 and 320 × 740 layouts.
- Confirmed tour navigation, dewan walk orientation, walking destination changes, map, bell action, basketball shot/result, penalty goal/result, and Escape return to walking.
- An optional basketball asset was temporarily removed from generated output, then restored. The campus remained usable; the explicit retry recovered without a full reload. All temporary asset moves were restored.
- Idle aerial observations held at **117 frames drawn and 81 tree-buffer uploads** across successive tool calls. This demonstrates the stopped render/update behavior in that view; it is not an FPS or battery benchmark.
- The design detector identified small-text warnings. Functional text was raised to at least 11 px; supporting help and the compact campus-first layout retain intentionally modest type sizes.
- `git diff --check` passed.

## Remaining evidence limits

No production deployment or physical-phone test was performed. No claim is made of a specific FPS gain, thermal improvement or measured load-time reduction. The campus remains a sizeable Draco-compressed model. Further spatially streamed building exports, texture atlases, baked room lighting or new species meshes would be separate asset-pipeline work; this pass establishes the runtime and navigation improvements without risking the current architectural or collision fidelity. Exact room plans and additional floors still need reference evidence and appropriate navigation implementation.
