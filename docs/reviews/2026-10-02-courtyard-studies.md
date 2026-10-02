# Courtyard realism pass — 2 October 2026

Implemented in the detailed `/campus/index.html` viewer, which is embedded on `/`:

- Historical amphitheatre study with curved brick planter, clipped hedge and procedural masonry paving; selectable destination and fifth tour stop.
- Bell-courtyard terrace and two benches; wider camera framing includes the complete monument.
- Shared geometry/collision/floor inputs in `data/courtyard-studies.mjs`.
- Reference provenance and uncertainty in `data/references/online/2026-10-02-courtyards.md`; visitor-facing historical-study label and reference link.

## Verification

Passed locally: `npm run typecheck`, `npm run build`, `npm run test:navigation`, `npm run test:viewer`, `node scripts/check-game-campus-navigation.mjs`, `npm run test:performance`, and `git diff --check`.

New navigation regression was observed failing before implementation at the planter collision assertion, then passed with the shared layout. It covers entry across the amphitheatre, exit towards the eastern wing, the existing bell approach, planter and bench collision, and pavement walking height. Existing checks preserve all 27 detailed-viewer classroom/office entrances and exits, both gates, dewan circulation and interaction behaviour.

Browser: inspected the new court on desktop and at 390 × 844. Selected the destination, entered/exited walk mode, verified the narrow-screen movement joystick and help state, returned to bell courtyard, and checked the revised bell framing. No console errors were captured. Desktop evidence: `2026-10-02-amphitheatre.jpg` and `2026-10-02-bell-garden.jpg`. These are local browser checks, not physical-device or deployment validation.

Impeccable's single detector pass reported two existing 11px text warnings in the viewer (small brand/attribution text); no new typography styling was introduced in this model-focused change.

## Remaining realism work

This pass does not make the complete campus photorealistic or survey-accurate. The amphitheatre photo is from 2006 and its exact current campus location is unverified. It is explicitly a historical study placed approximately in an existing courtyard. Bell-garden landscaping is interpretive. The inspected canteen reference was not enough to identify a current OSM footprint confidently, so no canteen building was fabricated or renamed.

Next useful work is to locate newer courtyard/canteen/academic-wing photos or usable frames from the supplied videos, compare the surrounding facades and corridor rhythm to the rendered model, then refine only supported architecture. Preserve existing user-corrected gate, hall and room locations. The current source GLB and Blender master are unchanged; these improvements are web-viewer geometry.
