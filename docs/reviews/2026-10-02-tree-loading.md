# Remove redundant tree-model downloads

The viewer previously fetched near (1,642,880 bytes), medium (220,144 bytes) and far canopy GLBs. `createVegetation` immediately replaced near/medium geometry with deterministic generated leaves and used only their material. Both GLBs have the same single untextured, double-sided, vertex-coloured Standard material: white base, metallic factor 0, roughness 0.8500000238418579.

The runtime now creates that material locally and fetches only the far GLB, whose masked texture and geometry are still needed. Near/medium source files remain intact. Two network requests and 1,863,024 uncompressed asset bytes are avoided per uncached tree load, along with parsing discarded geometry. This is asset-size accounting, not a measured network transfer or FPS improvement.

The viewer regression compares material properties against both actual source GLB headers and exercises the new far-only input, detail switching, unchanged idle-upload behavior and cleanup. Generated leaf positions and counts remain unchanged. Failure cleanup still disposes any successfully loaded far asset when the paired placement request fails, or when the viewer is disposed before completion.

Typecheck, viewer and navigation regressions and production build passed. Browser visual/FPS verification remains pending because of the previously reported browser URL-policy rejection. No new browser access route was attempted.


## Verification after browser approval

Following explicit browser approval, the current campus and bell courtyard render with foliage. Walk mode enters and Escape exits. Captured console warnings/errors were empty. Evidence: 2026-10-02-tree-browser.png. Visual smoke check now passed; no measured FPS or network-transfer claim is made.
