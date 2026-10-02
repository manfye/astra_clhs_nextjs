# Library study review

Added a separate library reading-room study based on the inspected Chung Ling Voice issue 37 page 35 photograph. It is available at `/campus/library-study.html` and linked from the campus Settings & help panel. Source and uncertainty notes are in `data/references/online/2026-10-02-library.md`.

Desktop browser inspection showed the table rows, shelving, blue columns, computer area and yellow ceiling. Keyboard `+` visibly moved the viewpoint closer. Initial ceiling lighting looked too brown and was adjusted. A subsequent point-light experiment produced an excessive ceiling highlight, so it was replaced with a downward spotlight. That final lighting version still needs visual review.

The 390-by-844 mobile viewport was applied and the accessibility tree showed the header and scene in separate layout regions. The turn was interrupted before its screenshot, reset-button and return-link checks. On resumption, browser security policy rejected reopening the local URL. No workaround was attempted. Mobile appearance, final spotlight rendering and those remaining interactions are not claimed verified. The previous browser session may still retain its mobile viewport override.

Geometry checks cover finite geometry/instance transforms, fewer than 100 mesh batches, clear initial eye-level view, floor/ceiling clearance and disposal of geometry/materials/floor texture. The viewer also releases its spotlight shadow resources on non-cached page exit and clamps a temporarily zero-size viewport to avoid an invalid camera aspect.

This is an approximate standalone room study, not a surveyed reconstruction or deployment. Campus walking routes are unchanged.

Final local checks after the spotlight and viewport changes: `npm run typecheck`, `npm run test:viewer`, `npm run build`, and `git diff --check` passed.

## Downlight batching optimization

The 28 identical recessed downlights now use one InstancedMesh and one shared cylinder geometry. Static scene inspection measured 68 → 41 mesh objects and 68 → 41 unique geometries; rendered-instance triangle count stays 73,836. Lamp transforms, material, cylinder dimensions and shadow flags are retained. The regression verifies every lamp position and cleanup. This reduces potential draw submissions by 27 when all lamps are visible, not a measured browser draw-call or FPS result. Browser visual comparison remains unavailable under the previously reported URL-policy restriction.


## Verification after browser approval

After explicit user approval, the Codex browser successfully opened the local viewer. Inspected final spotlight lighting at desktop size and 390×844: no previous concentrated ceiling hotspot; furniture, shelving and lights render. Keyboard plus zoom visibly changes the view; Reset restores it. Mobile header and scene occupy separate regions, expanded reference text remains readable, and the return link loads the campus. Temporary viewport override reset. Evidence: 2026-10-02-library-desktop.png and 2026-10-02-library-mobile.png. This supersedes the earlier browser-review blocker, not the approximate-layout qualification.
