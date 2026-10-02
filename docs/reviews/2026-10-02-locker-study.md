# Locker corridor architectural study

Added a separate interactive photo-informed study of the blue lockers, red heart motif, high louvres and ornamental canopy brackets. The model is explicitly unplaced, with a source link and a return link to the campus. Geometry generation is separate from the viewer. Rendering is event-driven; resize/control listeners, geometries, materials and renderer are disposed on page exit.

Passed typecheck, viewer regressions, production build and whitespace check. A focused runtime probe verified finite geometry and complete shared GPU resource disposal. Browser review checked colours, composition, return-to-campus navigation and the Settings & help entry. No console errors were captured. The study has orbit controls; it does not add a walkable campus location. Follow-up: a focusable scene now supports arrow-key pan, plus/minus zoom and R/Home reset, with a visible Reset view button. A responsive two-row portrait layout reserves space for controls instead of covering the model. The 390 × 844 browser review found and fixed intrinsic canvas-width overflow; final document width and scroll width both measured 390 px. The heart motif remains visible, and expandable help resizes the viewport. Keyboard zoom, pan and reset were exercised. Temporary viewport overrides were reset. Back/forward-cache page hides preserve the renderer; full page exit still disposes it. Physical-device performance remains unverified.

See `data/references/online/2026-10-02-locker-corridor.md` for provenance and limits.

![Locker corridor study](2026-10-02-locker-study.jpg)

The concrete floor now uses a small mipmapped procedural texture, not a copy of the source photo. Texture variation is interpretive.

![Portrait study review](2026-10-02-locker-mobile.jpg)
