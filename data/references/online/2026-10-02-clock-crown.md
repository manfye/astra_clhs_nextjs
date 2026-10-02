# Clock-tower crown reference

Source: [Chung Ling High School (October 2022)](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_(October_2022).jpg), CW Tan / PenangLion, own work, CC BY-SA 4.0. File description date is 13 October 2022; embedded metadata also records 08:14 that day. Upload was 24 October 2022. Inspected the 1280-pixel photograph directly in the browser on 2 October 2026. No copy is redistributed with the viewer.

The photograph clearly shows a stepped crown above the circular clock face, contrasting with the model's previous flat pediment cap. The runtime refinement removes only geometry above local y=19.95 in the narrow tower region, then adds a closed stepped crown with small coping projections. Existing dial, hands, lettering, lower masonry and entrance remain. Crown levels and dimensions in `data/clock-crown-study.mjs` are inferred from the photograph, not measured or surveyed.

The search result for the old clhspg.blogspot.com November 2019 archive redirected to an unrelated advertising site and was discarded without further interaction. It is not a modeling source.

Local validation: typecheck, viewer suite, build and diff check passed; ray tests verify three distinct heights, removal of the old flat cap and preservation of the clock dial/shared geometry. Browser inspection at Clock-tower frontage confirms the stepped silhouette. Screenshot: `docs/reviews/2026-10-02-clock-crown.jpg`. Local rendering does not establish deployment or exact architectural fidelity.

## Tower window refinement

The same photograph shows narrow, finely divided tower glazing, with a darker upper pair. Replaced the six flat four-pane windows with shallow wall reveals, green steel frames, four-row lower divisions and six-row upper divisions. Opening centres follow the existing approximate model; pane counts, recess depth and material values are interpretive. These shallow recesses do not imply reconstructed rooms behind the tower.

Ray checks confirm all six glazing surfaces sit behind the former wall plane while central masonry remains. Full viewer tests, typecheck and build passed. Browser review at the frontage confirms the darker upper pair and recessed edges; screenshot `docs/reviews/2026-10-02-tower-windows.jpg`. Upper-floor access and walking collision are unchanged.
