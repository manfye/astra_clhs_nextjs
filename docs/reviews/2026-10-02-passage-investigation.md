# Open-passage collision investigation

The user reported an apparently open ground-level passage that could not be entered. Its exact position has not yet been identified from the screenshot. No collision boundary has been changed on that basis.

Evidence gathered:

- The current game uses `createCampusNavigation`, including imported solid building footprints, obstacle rectangles, and special hall routing. A visible opening alone does not prove a corresponding opening in the navigation data.
- All 81 half-metre samples along the Form 6 walkway centre at local x=7.6, z=-20 through 20 were valid. This does not test the unidentified screenshot approach or prove every lateral entrance is open.
- Existing game regression routes pass for both hall foyer passages, both gates, and all 27 modeled ground-floor classroom/office entrances and exits.
- An offline Draco decode and eye-height ray probe across the rear cross-wing at x=-44 through 59, z=-49 through -35 found mesh intersections at every sampled x. This raw-export probe does not include runtime geometry replacements and cannot identify the screenshot or justify removing a barrier.
- The standard `test:navigation` command previously ran only the TypeScript/classic explorer checks. It now also runs the current game route checks and spatial-index equivalence checks. This closes a validation gap; it does not fix the reported passage.

Next evidence needed: the nearest destination or camera position for the screenshot, followed by the precise attempted movement and blocker. Browser inspection is currently unavailable following an explicit browser URL-policy rejection; no alternate browser route was attempted.

## Browser recovery and current approval blocker

A later check found no listener on port 3107. The local Next.js preview was restarted and reported ready. Browser tab metadata exposed a `data:` connection-error document, explaining the earlier protocol rejection; that was not evidence that HTTP itself was disallowed. The user refreshed the tab. A subsequent direct Codex browser access attempt was then rejected by automatic approval review, which treated access to the previously blocked localhost origin as a bypass without sufficiently specific authorization. The user has been asked to explicitly approve accessing `http://localhost:3107` through the Codex browser for rendering/control checks. That answer is pending. Do not treat automatic goal continuations as that approval, or use another browser/control surface to bypass the rejection.


## Verification after browser approval

The user explicitly approved local browser access and the Codex browser now works. The previous access blocker is resolved. The particular user-reported opening remains unidentified and unfixed; do not equate general courtyard rendering or walking-mode checks with reproducing that collision.
