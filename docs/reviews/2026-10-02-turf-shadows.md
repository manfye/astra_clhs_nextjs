# Campus turf rendering correction

The field and Form 6 lawn showed repeating ripples absent from the [official campus photograph](https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage-1024x683.jpg), inspected directly again on 2 October 2026. The image shows short, irregularly coloured grass; its upload path does not establish the capture date. No source photo is redistributed or used as a texture.

Inspection of the actual GLB found a strong normal texture repeated at 16× UV scale. Reducing its relief improved the walkway lawn but did not remove the field pattern. A rendered comparison with zero normal strength still showed the ripples, identifying another cause. Suppressing turf shadow casting removed the remaining self-shadow stripes. Turf continues to receive external shadows, visibly including the ball and goal in the final field view. The small authored grass tufts share this material and therefore no longer cast their own tiny shadows; this is an intentional rendering tradeoff.

The final change uses subtle normal relief, roughness 0.98, low environment response and mipmapped anisotropic filtering. It retains the original colour map, geometry, field markings, collisions and texture lifecycle. Shared turf materials are handled per mesh for the shadow flags, not merely once per material. No new GPU assets or draw calls are introduced.

Passed: typecheck, viewer tests, production build and whitespace check. A focused in-memory check verified shadow receiving and self-shadow suppression on both meshes sharing a turf material, while leaving an unrelated wall unchanged. Browser destination selection and rendering were reviewed at the Form 6 walkway, field and clock frontage; no console errors were captured. This is local browser evidence, not deployment or current surveyed ground condition.

![Corrected field turf](2026-10-02-turf-shadows.jpg)
