# Blender skills for the Chung Ling reconstruction

## Which workflows fit this campus?

| Workflow reviewed | Where it helps | Decision for this pass |
| --- | --- | --- |
| [Blender Image to 3D](https://github.com/majidmanzarpour/blender-game-skills/tree/main/skills/blender-image-to-3d) | Uses a reference view, repeated renders at the intended viewing size and inspection of the exported asset. It distinguishes visible details from inferred dimensions. | Best fit for recognizable school architecture. Compare the public-school photo with the field view, use the same camera for before/after screenshots, and load the export in Three.js. A single perspective photograph cannot supply a surveyed elevation. |
| [Reference Look Calibration](https://github.com/RobLe3/cc-blender-skill/tree/main/plugin/skills/reference-look-calibration) | Compares local brightness and colour once framing and geometry are stable. | Useful for judging how strongly the gallery shields the plaster behind the columns from skylight. Compare small wall and column patches so the bright sky and lawn do not dominate the result. |
| [Scenario for Blender](https://github.com/scenario-labs/skills/tree/main/skills/scenario-blender) | Can generate material and prop variants from references using its extension, API credentials and quoted generation credits. | A candidate for generic props with few distinguishing features. The clock entrance needs lettering and fittings at known model coordinates, which can be authored locally. |

The comparison is based on the authors’ published workflows. The implementation adapts the first two methods using the existing local Blender CLI and browser renderer. No third-party skill or service was installed or sent a campus photo.

## Photo and model evidence

The [school's official frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg) shows gold-toned lettering on a pale canopy, different glazed and timber-looking door patterns around the entrance, and a warmer lower band along the shaded classroom gallery. The [historical frontage review](2026-10-13-frontage-trees.md) also documents raised lettering. Exact materials, typeface, bay-to-photo correspondence, pane counts, paint boundary and dimensions are interpretations. The entry into the dewan follows the project's earlier user-confirmed access arrangement.

The new generator ray-samples the checked-in Blender campus export in a volume around the frontage. It measures how much sky is visible from each probe and stores the result for the viewer. The renderer applies it to indirect lighting. The sun and its shadows continue to respond to the chosen preset. The ground-floor bell passage, which is cut open after the campus GLB loads, has a local exclusion. The two-tone paint applies only to the gallery’s field-facing ground-floor plaster.

The canopy and three existing solid door panels receive a separate compressed GLB. Blender ray checks on the original panels identified the substrate and the plaster around them. The resulting sign letters, timber frames, panes and hardware are modeled details. The generator is `blender/scripts/build_frontage_finish.py`. It regenerates the two assets under `blender/game/frontage/` and leaves the campus master intact.

## How to inspect the result

In the detailed explorer, select **Front classroom gallery** to compare the sheltered back wall with the outer columns. Select **Clock-tower entrance** for a closer look at the lettering and doors. The reference's capture date, camera intrinsics, sunlight and paint reflectance are unknown. Screen brightness comparisons describe the appearance of the images, not measured site lighting.

At 1250 × 800 in the Daylight preset, the median 8-bit greyscale value of the lower wall patch (x 193–228, y 470–511) went from 176 to 105. The column patch (x 477–494, y 408–447) went from 215 to 204. The wall-to-column ratio therefore fell from 0.82 to 0.51. For a qualitative reference, small corresponding regions in the official 1024 × 683 photograph (wall at x 879–885, y 493–499 and column at x 918–920, y 490–499) gave 118 and 223, a ratio of 0.53. These are individual image patches from different cameras and exposures. The comparison checks the direction and approximate size of the contrast change.

[Matched browser views before and after](../../../docs/reviews/2026-11-29-gallery-comparison.jpg) · [Entrance detail in the browser](../../../docs/reviews/2026-11-29-clock-entrance.jpg)
