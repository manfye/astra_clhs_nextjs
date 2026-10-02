# Huai Ze Hall courtyard exterior — 2 October 2026

Inspected [CLHS Huai Ze Hall.JPG](https://commons.wikimedia.org/wiki/File:CLHS_Huai_Ze_Hall.JPG), Eng Aun, Cheng, photographed 25 September 2006, CC BY-SA 2.5. The file identifies the view as Huai Ze Hall seen from Block F. The 960 × 720 preview shows the bell at left, pale hall masonry, tall vertical piers, large lower windows with a fine grid, and a pitched clay roof. The smaller adjoining volume and exact bay counts are not established by the model. Reference only: the photograph is not copied into application assets.

The separate bell photograph uploaded in June 2025 (capture date unverified) reviewed in `2026-10-02-bell-landscape.md` supports a pale hall-side wall and fine window grid behind the bell, but does not establish that all details of the 2006 elevation remain current. The new exterior is a photo-informed approximation fitted to the existing model, not a current survey.

## Authoritative model issue found

Browser comparison from the west courtyard showed a generic two-row window facade hiding the detailed hall. Inspection of the exported Draco geometry located the legacy shell at about X=-5.83 and X=20.47. Its generic window materials were retained from the earlier massing model. The existing hall's interior glass is inset at about X=-4.97 and X=18.97.

The runtime now subtracts only the hall-side portions of legacy materials 458, 468, 580, 582 and 583 between Z=-94 and -54 and Y=0.4 and 12.15. Triangle clipping interpolates UVs and preserves geometry outside these boxes, including the adjoining frontage. The detailed Hall materials and tiled roof are excluded. Raw OSM data, source GLBs and Blender masters remain unchanged.

Pale exterior cladding, piers, deep window reveals and a four-column/six-row frame follow the existing interior openings. The glass, curtains, room, ceiling and stage remain visible and connected. Dimensions, panel counts and frame proportions are inferred. Existing conservative collision boundaries are retained; windows are glazed and are not walking entrances. A new 'Huai Ze Hall · courtyard side' destination exposes this relationship for inspection.
