# Frontage, roofs and neighbourhood rebuilt from photographs

Photographs were compared by eye with fixed explorer views on 24 December 2026. They guided proportions and colours only. No photograph is redistributed or used as a texture.

## Sources

| Photograph | Used for |
| --- | --- |
| [Official school frontage](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg) (uploaded April 2025) | Centre block proportions, white paint, sash colour, clock, bells, gold motifs, towers behind |
| [Front view](https://commons.wikimedia.org/wiki/File:Chunglingfrontview.jpg), [October 2022](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_(October_2022).jpg) and [July 2022](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_(220723)_01.jpg) | Parapet steps, fins, gallery wings, trees and turf |
| [Penang Travel Tips](https://www.penang-traveltips.com/chung-ling-high-school.htm) (2005) | Full width of the frontage |
| [Block B](https://commons.wikimedia.org/wiki/File:CLHS_Block_B.JPG), [Block C](https://commons.wikimedia.org/wiki/File:CLHS_Block_C.JPG), [Block E](https://commons.wikimedia.org/wiki/File:CLHS_Block_E.JPG) | Hipped brown tile roofs with small gablets, cream panels and railings |

## Changes and limits

| Area | Change | What remains estimated |
| --- | --- | --- |
| Centre block | 24 m wide instead of 40 m, with a 5.8 m clock tower instead of 8 m. Stepped parapet, fins, green sashes, open entrance | One photo pixel was taken as about 82 mm, calibrated on the model's existing wing height. Every dimension is a photo estimate |
| Academic wings | Hipped ends replace the gables of the [October study](2026-10-13-campus-buildings.md) | The Block C photograph shows one wing. The matching roof on the other wing, the pitch and the number of gablets are assumed |
| Paint and light | White structure, cream infill, greener turf, clearer daylight | Matched by eye across cameras with different exposure |
| Neighbouring blocks | Windows, floor bands and pitched roofs over mapped outlines | Heights, windows and roof forms are illustrative |
| Streets | 7,394 homes and 6,220 trees fill unmapped land around mapped roads, rivers and buildings | **All are illustrative.** They do not record real houses or trees |
| Towers | Balconied white facade on the mapped 40-storey block, OSM way 994854460. Two slimmer towers behind the clock tower | The two slimmer towers are placed from the photograph and have no mapped outline |

Mapped outlines are © OpenStreetMap contributors, ODbL. Their way IDs remain in `data/air-itam-setting.json` and `src/components/campus-data.json`.

## Rebuild

These builders need Node only, not Blender.

```sh
npm run build:frontage
npm run build:neighbourhood
npm run optimize:assets
```

`data/centre-block-study.mjs` holds the frontage dimensions and its walking collision. Run `node --experimental-strip-types scripts/export-game-navigation.mjs` after changing them.

[Before and after](../../../docs/reviews/2026-12-24-photo-rebuild.jpg)
