# Clock-tower crown reference

Source: [Chung Ling High School (October 2022)](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_(October_2022).jpg), CW Tan / PenangLion, own work, CC BY-SA 4.0. File description date is 13 October 2022; embedded metadata also records 08:14 that day. Upload was 24 October 2022. Inspected the 1280-pixel photograph directly in the browser on 2 October 2026. No copy is redistributed with the viewer.

The photograph clearly shows a stepped crown above the circular clock face, contrasting with the model's previous flat pediment cap. The runtime refinement removes only geometry above local y=19.95 in the narrow tower region, then adds a closed stepped crown with small coping projections. Existing dial, hands, lettering, lower masonry and entrance remain. Crown levels and dimensions in `data/clock-crown-study.mjs` are inferred from the photograph, not measured or surveyed.

The search result for the old clhspg.blogspot.com November 2019 archive redirected to an unrelated advertising site and was discarded without further interaction. It is not a modeling source.

Local validation: typecheck, viewer suite, build and diff check passed; ray tests verify three distinct heights, removal of the old flat cap and preservation of the clock dial/shared geometry. Browser inspection at Clock-tower frontage confirms the stepped silhouette. Screenshot: `docs/reviews/2026-10-02-clock-crown.jpg`. Local rendering does not establish deployment or exact architectural fidelity.

## Tower window refinement

The same photograph shows narrow, finely divided tower glazing, with a darker upper pair. Replaced the six flat four-pane windows with shallow wall reveals, green steel frames, four-row lower divisions and six-row upper divisions. Opening centres follow the existing approximate model; pane counts, recess depth and material values are interpretive. These shallow recesses do not imply reconstructed rooms behind the tower.

Ray checks confirm all six glazing surfaces sit behind the former wall plane while central masonry remains. Full viewer tests, typecheck and build passed. Browser review at the frontage confirms the darker upper pair and recessed edges; screenshot `docs/reviews/2026-10-02-tower-windows.jpg`. Upper-floor access and walking collision are unchanged.

## Bell ornament geometry refinement

The paired gold ornaments beside the clock retain their existing approximate placement. Their simple cone meshes are replaced with curved, hollow bell shells, rolled lips, clappers and suspension loops. The photograph supports the paired bell silhouettes; shell thickness and concealed hardware are modeling interpretations, not verified construction details.

Focused ray checks verify an open mouth and removal of the old cone without cutting the neighbouring tower wall or altering shared geometry elsewhere. Typecheck, full viewer suite and production build passed. The browser initially returned a zero-width viewport; a temporary 1280-by-720 override restored visual inspection, then was reset. The complete frontage was reviewed and saved as `docs/reviews/2026-10-02-tower-bells.jpg`. Navigation geometry is unchanged.

## November 2026 dial and school name

The full-resolution school photo shows a pale clock centre, dark hands, pale hour panels in a dark ring, and a brown outer bezel. The existing 鍾靈中學 glyphs occupy a narrow, projecting masonry strip below the clock. Each character appears roughly half as wide as the dial. The model retains the four raised lettering meshes within their original material batch and enlarges each glyph uniformly. Their spacing, the pier dimensions, the indicated time and the fine numeral styling are interpretive. [School frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage.jpg)

The fixed desktop field view now resolves a 12-pixel first character against a roughly 25-pixel dial. The median centre-to-bezel luminance difference is 120 on an 8-bit scale. The scene uses original dial artwork, and the map links to the public photo from the frontage, entrance and front gallery. [Matched browser views](../../../docs/reviews/2026-11-30-clock-inscription.jpg)

The front windows also read green in the field photograph. A daylight pane sample in the model changed from RGB (30, 49, 47) to (83, 118, 100). Refraction now uses the distance to the window batch's bounding box. From the field the nearest glass was approximately 66 model metres away, although the old bounding sphere reached within 54 metres of the camera. The distant material uses a green tint and close views retain the original refractive material. At the fixed desktop field view the renderer submitted 3,081,227 triangles, down from 6,153,038.
