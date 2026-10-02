# Open-passage collision investigation

The user reported an apparently open ground-level passage that could not be entered. Its exact position has not yet been identified from the screenshot. No collision boundary has been changed on that basis.

Evidence gathered:

- The current game uses `createCampusNavigation`, including imported solid building footprints, obstacle rectangles, and special hall routing. A visible opening alone does not prove a corresponding opening in the navigation data.
- All 81 half-metre samples along the Form 6 walkway centre at local x=7.6, z=-20 through 20 were valid. This does not test the unidentified screenshot approach or prove every lateral entrance is open.
- Existing game regression routes pass for both hall foyer passages, both gates, and all 27 modeled ground-floor classroom/office entrances and exits.
- An offline Draco decode and eye-height ray probe across the rear cross-wing at x=-44 through 59, z=-49 through -35 found mesh intersections at every sampled x. This raw-export probe does not include runtime geometry replacements and cannot identify the screenshot or justify removing a barrier.
- The standard `test:navigation` command previously ran only the TypeScript/classic explorer checks. It now also runs the current game route checks and spatial-index equivalence checks. This closes a validation gap; it does not fix the reported passage.

Next evidence needed: the nearest destination or camera position for the screenshot, followed by the precise attempted movement and blocker. Browser inspection is currently unavailable following an explicit browser URL-policy rejection; no alternate browser route was attempted.
