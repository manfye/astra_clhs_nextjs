# Completed comprehensive building: evidence for reconstruction

## Completion and campus identity

[Buletin Mutiara, 17 December 2022](https://www.buletinmutiara.com/锺灵国中综合楼落成/) reports the opening of the five-storey building for Chung Ling National Type High School. It also reports a grant for additional roof coverage over the top-level ventilation court; completion of that later roof work is not established here.

[The adjacent private school's history](https://clphs.edu.my/history), its 2022 entry, explicitly distinguishes the National Type school's new building from the older science, technology and workshop buildings transferred to the private school. Its small linked photograph shows a two-storey building, so it is not a reference for the five-storey replacement. These transfers require a current boundary/use audit; do not rename model buildings from proximity alone.

## Directly inspected photographs

[Chung Ling Voice issue 37, November 2022, pages 33–35](https://online.fliphtml5.com/hovfo/lnnm/#p=32), inspected in the browser on 2 October 2026:

- Page 33: completed contemporary façade, white structural grid, dark grey bands, yellow accents, recessed glazing and a lower terracotta-tiled walkway. A second view includes surface parking.
- Page 34: an internal open court with galleries, and a heritage corridor with turned balustrades and overhead lights. The accompanying architect interview describes reusing 144 balusters from the demolished building.
- Page 35: gym and library photographs establish additional future interior references, not measured room layouts.

This is substantially stronger evidence for the replacement than the old G Block photo uploaded in 2025. Photos were inspected, not copied into the application. Publication date bounds the photographs but does not establish current 2026 condition. No redistribution licence was established.

## Current model gap and next geometry work

Inspected `src/components/campus-data.json` and `blender/scripts/build_campus.py`. The generic generator defaults missing levels to two, with illustrative pitched roof sections. The campus data contains no semantically identified comprehensive building. Ways 991613590 and 991613591 have null levels; their local bounds are respectively x −62.17…61.44, z −21.18…21.42 and x −54.38…−13.72, z −10.62…13.71. Neither is confirmed as the replacement footprint.

Before replacing geometry, identify the building against a geolocated overview or site plan and reconcile the transferred facilities. Then replace the appropriate generic volume with the five-storey courtyard massing, façade bays and heritage walkway; retain original OSM IDs and label inferred dimensions. Keep upper galleries inaccessible until stairs and floor collision exist. The photographs do not justify guessing placement or modelling every room from text.

## Aerial location match — follow-up

Inspected the [Google Maps aerial view centred on the model origin](https://www.google.com/maps/@5.4032,100.2952,214m/data=!3m1!1e3). It shows a large modern east–west block directly south of the hall and its two planted courtyards. The block has a pale roof, a long covered central opening, dark parallel roof arrays, a stepped southern edge and parking on that side. This arrangement matches the contemporary massing and parking photographs in issue 37. The visible road/drive slopes northeast along the southern frontage.

This supports an **interpretive location match to the area of ways 991613590 and 991613591**, resolving the previous campus-location uncertainty. It does not verify their old polygon outlines as the new building footprint. Approximate map-click observations and attribution are recorded separately in `data/comprehensive-building-location.json`; they are roof-image observations, not measured ground-wall coordinates. Imagery copyright 2026 is not a capture date.

The next geometry pass should address this whole cluster, including the low generic slabs and the two pitched-roof sections centred at (3, −15) and (−37, 16). First inventory all runtime meshes, existing connected rooms and navigation barriers in that region. Preserve the hall and its courtyard wings to the north, and the separate Form 6 building to the south. A coherent replacement needs a courtyard opening, five-storey silhouette, modern façade and ground-level heritage walkway; changing only the material or height of one polygon is insufficient.

## Heritage walkway runtime study

Added a walkable south-frontage canopy with turned balustrades and hanging lamps, informed by the issue 37 photographs. Its alignment follows the approximate replacement frontage; the length, bay count, rail spacing, entry openings and dimensions are inferred. The model does not claim to reproduce the documented count of reused historic balusters. Interior doors are not inferred from the corridor photo. The middle rail opening and open ends connect to the existing outside route; upper floors remain inaccessible.

## Courtyard galleries

The runtime now represents the courtyard galleries visible in issue 37 page 34 with recessed upper walls, columns, parapets and glazed panels. Recess depths, glazing divisions and court paving are interpretive. Corrected hole winding makes the inner masonry faces visible from the courtyard. A camera destination permits visual inspection; choosing Walk still starts at the ground-floor heritage walkway. No upper access or surveyed room arrangement is implied.

## Partial roof-cover study

The inspected aerial view shows a long ribbed cover in the central roof area. Added a partial cover above the eastern section of the approximate courtyard, with shallow pitch and repeated framing. Exact extent, sheet material/translucency and support design are inferred; no structural specification is claimed. This reflects aerial appearance of unknown capture date rather than asserting it appears in the 2022 open-court photograph. Position parameters are in `data/comprehensive-building-study.mjs`. Existing observation attribution remains in the location JSON; no imagery is packaged.

## Enlarged façade comparison

Re-inspected the full-resolution page 33 image in the browser. The broad façade shows a yellow frame enclosing several window bays, an upper charcoal section, and a smaller blue vertical accent. Replaced the prior unsupported repeated yellow strips with this approximate composition on the south façade; exact dimensions and orientation remain inferred from the combined photo/aerial match. The photo suggests different roof heights across the block, unlike the current uniform-height study. That massing discrepancy remains open and is not resolved by this colour pass. No new photographic assets were copied.

## Stepped silhouette refinement

Re-inspected issue 37 page 33 at full resolution after the window-surround pass. The charcoal western volume visibly rises above the yellow-framed eastern wing. Replaced the uniform-height model with a five-storey west / four-storey east interpretation, transitioning at local x=2.24. This is a visual fit, not a verified storey schedule or measured height. Upper wing ends are capped while preserving the courtyard notch. The partial aerial-informed canopy was lowered to meet the lower roof; its structure, material and elevation remain inferred. See `docs/reviews/2026-10-02-stepped-comprehensive.md` for local geometry and browser checks.

## Western balcony refinement

Added the three yellow balcony fronts visible at the left side of the page 33 exterior photograph. These are actual recessed wall notches with retained slabs and inset glazing, not yellow overlays on flat windows. Their position, width and depth remain an approximate fit. Review and geometry evidence: `docs/reviews/2026-10-02-western-balconies.md`.

## Later-source distinction — 3 October 2026
The [issue 43 development-plan audit](2026-10-03-development-plan-audit.md) separates the existing comprehensive building from the proposed ten-storey hostel. The latter's floor schedule cannot establish the placement of our library or gym studies. Its projected 2026 start is not completion evidence.

## Solar roof follow-up — 3 October 2026
The [solar roof assessment](2026-10-03-solar-roof.md) documents the completed April 2023 installation and an aerial-informed western roof correction. The courtyard remains clear below its new upper cover; exact structure and array dimensions are inferred.
