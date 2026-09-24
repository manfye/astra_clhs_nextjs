# Photo comparison passes — 23 September 2026

Scope: SMJK Chung Ling, Air Itam, Penang. These are visual refinements to the web explorer, not a surveyed reconstruction or an update to the Blender master/GLB.

## Inspected references

1. [Official school frontage photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg), linked through [the official school website](https://wp.clhs.edu.my/). Inspected directly in the browser. Capture date unknown; `2025/04` is an upload path, not evidence of capture date. Visible: dark clock dial/light markings, green subdivided windows, white facade, slender entrance poles, lawn. Used only as visual evidence; photograph is not bundled or used as a texture.
2. [13 October 2022 wide view](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_(October_2022,_wideshot).jpg), CW Tan / PenangLion, CC BY-SA 4.0. Inspected the currently served 960px image. Supports the white frontage, green windows, open field and mature trees. Historical context, not a claim about September 2026 conditions.
3. [Chunglingfrontview](https://commons.wikimedia.org/wiki/File:Chunglingfrontview.jpg), Hew Jin Hong / Hew Jhong, page date 2019, caption circa 2018–2019, CC BY-SA 2.0. Inspected the currently served 960px image and provenance. Cross-check for the dark clock, frontage/window rhythm and open field. Not used to infer exact tree/pole positions or current temporary decorations.

## Loop 1 — clock identity

Compared the official photograph to the local Clock-tower frontage view. The model had an ivory dial and bronze rim. Changed to dark dial/rim and light hands/markings. The export shares the clock-marking material with Chinese school lettering: vertex colours isolate the dial so the lettering remains dark. Browser review revealed undersized original numerals; added an original procedural 512px dial texture with larger Roman numerals, retaining the model's existing hands and time. Exact dial typography/time are illustrative.

## Loop 2 — front window rhythm

Reviewed the 2022 photo and the closer official photo against the local frontage. Added two intermediate horizontal rails to each of twelve existing central-wing windows, producing a finer four-row grid. These are approximate dimensions fitted to the existing openings, not measured pane sizes. Twenty-four rails share one instanced batch; existing openings remain unchanged.

## Loop 3 — entrance poles

Reviewed the circa-2018–2019 image and checked the entrance detail against the official photograph. Added three slender bare poles and small bases in front of the tower. Pole count is based on the official view; placement, spacing, heights and bases are approximate. Flags/temporary decorations were not inferred. Geometry and collision use the same layout constants, and the central approach remains open.

## Implementation and verification

- `blender/game/campus-photo-details.mjs`: clock colours/procedural dial and instanced rails/poles.
- `blender/game/campus-photo-layout.mjs`: shared approximate pole geometry/collision layout.
- Added four draw batches (window rails, poles, bases, dial), one 512px generated texture, no photo download dependency or new animation loop. Existing scene cleanup disposes their GPU resources.
- Local typecheck, production build, viewer checks, navigation suite, detailed campus navigation checks passed. Focused tests cover lettering isolation, pole collision, clear approach, instancing and disposal.
- Desktop frontage visually inspected before/after; walking mode entered successfully; mobile 390 × 844 controls inspected. Automated collision checks cover passage around each pole. This is not physical-device, measured GPU-performance, surveyed-geometry or deployment proof.
- Original compressed source models and verified WebP derivatives are unchanged.
