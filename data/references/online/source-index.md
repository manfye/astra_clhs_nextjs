# Online photo reference review — 7 September 2026

This is a curated review of accessible references, not an exhaustive index of every online photograph. Photographs were inspected in the browser and used to guide geometry; they are not redistributed or embedded as model textures. Capture dates and exact dimensions are generally unknown.

| Source | Inspection and evidence | Applied to model | Limits |
| --- | --- | --- | --- |
| [Official school image](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg), on [SMJK Chung Ling's website](https://wp.clhs.edu.my/) | Visually inspected. White stepped clock tower, dark round clock face, small gold bells, vertical Chinese lettering, green window grids, columns and an entrance grille; lawn and trees in foreground. | New north-facing clock-tower study and columned frontage on the northern academic bar. | URL contains 2025/04, but does not establish capture date. Dimensions, lettering typeface and connection to OSM geometry are approximate. |
| [Jordan Lye Photography: Chung Ling High School G Block](https://www.jordanlye.com/blog/2020/8/chung-ling-high-school-g-block), published 12 August 2020 | Read page and inspected façade, roofed walkway and court views. Text explicitly describes G Block being removed for a five-storey replacement. | Steel canopy, column bases, backboards, hoop supports and blue/red court palette inform the mapped southern court. | Historic evidence, not verification of current courts or G Block. No additional G Block replica was created from these photos. |
| [Court image 1JOR_4091](https://images.squarespace-cdn.com/content/v1/56b0b3485dc6de0498886bb3/1597242862614-2RD0KTOIBPSU10QGCFKI/1JOR_4091.jpg) | Visually inspected at full browser size. Open sides, metal roof members, transparent backboard and padded support, aged blue/red floor. | Open court mesh replaces the solid OSM roof extrusion. Court count, layout, truss spacing and dimensions are inferred. | The pictured court is not independently matched to the OSM roof ID. |
| [Official school history](https://wp.clhs.edu.my/history/) | Read via web search. Describes the historical campus and hall development. | Context only. | Historical prose is not a dimensional drawing. |
| [Wikipedia campus gallery](https://en.wikipedia.org/wiki/Chung_Ling_High_School) | Image search surfaced D Block corridor, Gate C walkway, locker corridor, clock tower and flood photos. Direct Wikimedia image access returned HTTP 429. | Listed as future reference leads; no precise geometry inferred from inaccessible images. | Search captions can be unreliable. A flooded lawn must not be mistaken for a permanent pond. Similar-name schools in search results were excluded. |

Existing user-supplied classroom, bell and hall photographs remain the interior/bell references. The two user-provided drone videos remain linked in the model's About panel and main README.

## Geometry and navigation

- `landmarks.ts`: approximate clock tower/frontage and open covered courts.
- `site-layout.ts`: court orientation derived from OSM way 276973515, plus shared landmark collision rectangles.
- Court corners follow the mapped rectangle at approximately (-22.91, 132.31) local metres, rotated to its mapped edges. Court count and surface markings are illustrative.
- The clock tower sits at the northern academic frontage, facing the mapped field. The core wall has a collision footprint; its entrance grille is closed. The promenade outside remains walkable.
- New posts and hoop supports collide with the player. Walking directly through the court is tested.
- Subtle grain/bump, canopy lobes and branch geometry are procedural approximations. This remains a developing reconstruction, not photogrammetry or a photorealistic as-built digital twin.

## 23 September 2026 web viewer refinement

See [three photo comparison passes](2026-09-23-photo-passes.md) for inspected official/2019/2022 photographs, capture-date limitations, clock/window/pole changes and local validation.

## 2 October 2026 turf comparison

The official frontage photograph was inspected again to compare the lawn. Its short, subtly varied grass informed reduced surface relief and removal of turf self-shadow striping in the viewer. Original turf colours remain; no photo texture, geometry or site-condition claim was added. See the [rendered review](../../../docs/reviews/2026-10-02-turf-shadows.md).

## Photo date correction — 2 October 2026

June 2025 upload metadata does not verify photo capture dates or current campus condition. See the [G Block evidence and photo date audit](2026-10-02-photo-date-audit.md). This qualification applies to earlier June 2025 reference headings.

## Comprehensive building — completed 2022

The replacement is confirmed by opening coverage and photographed in the alumni bulletin. See [evidence and current model gap](2026-10-02-comprehensive-building.md). Its footprint association is still unresolved; older transferred facilities also need a campus-use audit.
