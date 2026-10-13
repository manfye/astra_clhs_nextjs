# Wider campus improvement: completion evidence

Objective: improve other campus buildings and courtyards from additional online photographs, especially roofs, windows and trees, so the whole campus looks more realistic.

| Requirement | Current evidence |
| --- | --- |
| Additional campus-specific photo research | Directly inspected Block C and Form Six photographs with file provenance; rendered the labelled supplier aerial on printed PDF page 15; re-inspected alumni issue 37 pages 33–34. Sources, dates/licences and limits: `data/references/online/2026-10-13-campus-buildings.md`. |
| Other buildings and roofs | Both long academic wings have visible ceramic courses, pale gables, ridge caps and gutters after bounded legacy-gable removal. Form 6 has a flat-roof/parapet study and upper frontage fins. Hall, comprehensive roof steps, solar arrays and covered-court roofs are retained. |
| Window detail | Both academic wings have upper-floor divisions fitted outside the actual source walls; Form 6 grids fit served 1.7 × 1.65 m panels; comprehensive facade and courtyard have finer divisions/transoms and sky-tinted inner glazing. |
| Courtyards | Academic gallery rail detail, leaf-cluster amphitheatre hedge, and comprehensive court rail/upright/paving refinements are visible. Bell paths and landscaping boundaries remain. |
| Campus-wide trees | Near/medium crowns have irregular overlapping lobes inside the retained envelope; distant canopy cards respond to lighting/shadows. Existing canopy placements, tree trunks, culling, LOD and idle-buffer caching remain. |
| Source and approximation boundaries | Raw OSM files have no diff; derived footprint/roof inputs retain IDs in `data/`. Photo dates, roof dimensions, pane counts and forms are qualified. User photos remain private; no new public reference photograph/PDF is packaged. Source Blender/GLB files are unchanged. |
| Walking/access | Navigation suite covers all 27 room/office entrances, both gates, dewan, bell passage, courtyard entries, Form 6 walkway and car park. Added upper detail is above ground access. Form 6 remains non-enterable; upper floors remain inaccessible. Browser walking starts at the west courtyard and Form 6 walkway were checked. |
| Build, rendering and cleanup | Typecheck, build, viewer, navigation, performance/asset checks and `git diff --check` passed. Focused checks cover source roof removal, shared neighboring geometry, tile triangle budget (<220,000 new academic-roof triangles), panel alignment/winding, head clearance and resource disposal. Two reviewer passes found no important/critical issues. |
| Browser review | Final academic roof/courtyard, Form 6, comprehensive courtyard and amphitheatre views inspected. 390 × 844 views, portrait recovery, Low/High, Daylight/Golden hour and doodle compatibility checked. Final captured browser log had no warnings/errors. |

## Rendered evidence

- `/private/tmp/clhs-campus-roofs-2026-10-13.jpg`: both academic roofs, courtyards, retained hall and comprehensive/solar context.
- `/private/tmp/clhs-academic-courtyard-2026-10-13.jpg`: upper glazing/rails and foliage.
- `/private/tmp/clhs-form6-study-2026-10-13.jpg`: flat roof, fins and fitted windows.
- `/private/tmp/clhs-comprehensive-courtyard-2026-10-13.jpg`: court glazing, rails, paving and retained partial cover.

This proves a local photo-informed improvement pass across the wider campus, not surveyed current geometry, physical-device performance, deployment or user acceptance of every inferred detail. Buildings lacking a reliable photo/location match are not newly named or rebuilt. No staircase/toilet configuration is added without the previously required evidence.
