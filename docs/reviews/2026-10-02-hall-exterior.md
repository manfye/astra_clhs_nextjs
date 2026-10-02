# Hall courtyard facade review

See `data/references/online/2026-10-02-hall-exterior.md` for reference provenance, the hidden-shell finding and approximation boundaries.

Implemented `campus-hall-exterior.mjs` and a reusable geometric box subtraction utility. The facade uses twelve instanced batches and shared materials. The temporary clipped geometry replaces and disposes the original runtime buffer; normal scene disposal covers the new frames and plaster. The source asset files and geospatial inputs are not rewritten.

Checks passed: typecheck, viewer suite (including the new hall test), navigation suite, detailed game-campus navigation routes, production build, and whitespace check. The clipping test measures retained surface area, checks interpolated UVs, ray-tests the opening and surrounding wall, preserves unrelated and detailed-hall geometry, and checks resource disposal. Destination regression checks verify safe walking spawns. Existing navigation tests cover all 27 rooms, both hall routes, the mirror, stage and gates.

Browser inspection caught and corrected the initially occluded facade. Final review verified the courtyard view, entered/exited walking from the new destination, and inspected the retained dewan interior through its existing interior viewpoint. No console errors were reported. Saved `2026-10-02-hall-courtyard.jpg`. These are local checks, not deployed or physical-device proof.

Remaining limitations: the side facade is fitted to a pre-existing approximate shell; the adjoining lower volume and exact roof/elevation proportions still differ from the historical photograph. No claim of whole-campus realism or present-day surveyed accuracy is made.
