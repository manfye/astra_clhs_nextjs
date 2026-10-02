# Form 6 walkway — local review

Added a selectable Form 6 covered walkway study and included it in the short tour. Slim dark posts replace only the legacy corridor post batches; grey paving, restrained joints and small concrete feet improve its character using a public photograph uploaded in June 2025 (capture date unverified). The existing canopy and building remain. Exact placement and dimensions are approximate; see the [source assessment](../../data/references/online/2026-10-02-form6-walkway.md).

The runtime now uses six objects, including five instanced batches, with shared resources disposed by the existing scene cleanup. A follow-up photo comparison added shallow canopy ribs and edge supports, plus 84 subtly varied concrete paving panels with a mipmapped procedural cement texture. Placement inputs are shared with walking collision and the raised paving floor. The center route remains clear along the complete corridor; post centers are blocked. Upper floors remain inaccessible.

Validation passed: `npm run typecheck`, `npm run test:viewer`, `npm run test:navigation`, `node scripts/check-game-campus-navigation.mjs`, `npm run build`, and `git diff --check`. The focused walkway regression covers the complete center route, every post, floor height and bounds, instancing and GPU resource cleanup.

The follow-up test also covers canopy head clearance, panel count, mipmap filtering, instance colours and shared texture disposal. A Block D photograph was inspected and documented as an unresolved location lead; its facade was not transferred to an unrelated building.

Local browser review at port 3107 confirmed destination selection, entry and exit from walking mode, visible paving and repeating posts, and no captured console errors. This is local verification, not deployment or a surveyed reconstruction.

![Form 6 walkway study](2026-10-02-form6-walkway.jpg)
