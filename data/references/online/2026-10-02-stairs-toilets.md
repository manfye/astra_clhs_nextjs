# Staircase and toilet research — 2 October 2026

## User constraint

The user requested staircases and toilets, then clarified: check online; if evidence cannot be found, do not add them. This supersedes the proposed approximate placement approach. No stair or toilet geometry was added in this pass.

## Findings

- [Nick Chan, Chung Ling High School 2009 Graduation Ceremony](https://nickchan.net/chung-ling-high-school-2009-graduation-ceremony/), published 9 February 2010, describes visiting the school's VIP toilet following the ceremony. Page text was inspected. The linked image IMG_4229 resolves to `https://farm3.static.flickr.com/2579/4084810199_a4ef04554a.jpg`, but image retrieval failed. The text establishes a historical account, not a current location, dimensions, or usable layout. No image details are inferred from its filename.
- [Yiming Liu, Confucian modernity in the architecture of Penang's Chinese community](https://doi.org/10.1080/13602365.2024.2430481), The Journal of Architecture 29:5–6, 752–770, is an architectural research lead. A third-party indexed excerpt describes a 1950 campus plan with southern kitchen/toilet/bathroom facilities. Publisher full-text and PDF access returned 403; the plan itself was not inspected. This cannot support current placements.
- [GenYong, February 2010 archive](https://genyong988.blogspot.com/2010/02/) has an indexed account of a toilet used by Form 4 students. Direct page retrieval failed; image and precise location remain unverified.
- Searches in English and Chinese did not locate sufficiently supported current staircase placements or configurations. A photo lead for a backstage stairway belonged to Chung Ling **Private** High School and was excluded.

## Decision

Do not add either feature from these sources. Revisit only if online photographs or plans establish the relevant location and sufficient architectural detail for SMJK Chung Ling Penang. Mere historical existence, nearby-property advertisements, and Butterworth/private-school images do not satisfy this requirement. Upper-floor walking remains disabled.

## User correction — 3 October 2026
The user supplied `codex-clipboard-98e36e04-2154-43aa-b2ea-3102e743c4c6.png` and stated “here should have the stairs to go up.” This provides direct user evidence of a staircase at the pictured roof junction. It supersedes the absence-of-location-evidence conclusion for that location only; it does not establish toilets or other staircases. The screenshot remains outside `public/`.

Exact world position and flight orientation are pending landmark clarification: by inspection time the live camera had moved to the front classroom façade, different from the supplied roof view. Do not assign the staircase to that later camera position. Current navigation has only a single floor height per horizontal coordinate; climbable stairs require connected upper-floor surfaces and height-aware collision checks, not decorative steps alone. No geometry or navigation was changed while the location is unresolved.

### Landmark clarified and Google Maps checked
The user subsequently identified the **front classroom block beside the clock tower** and clarified that the empty second floor should connect to the staircase. This excludes the comprehensive building. Exact flight orientation and the specific bay within the frontage remain unconfirmed.

At the user's request, inspected Google Maps satellite imagery with Globe view enabled and the tilt control switched to 3D. The view around 5.4037359,100.2952 showed the front block, central hall connection and roof outlines, but did not resolve stair flights, landings or interior corridor openings. The tilted imagery is not evidence of a detailed reconstructed stairwell. Saved local comparison: `docs/reviews/2026-10-03-front-block-map-check.png`. Source: https://www.google.com/maps/@5.4037359,100.2952,213m/data=!3m1!1e3 . Attribution: Imagery ©2026 Airbus, Maxar Technologies; Map data ©2026 Google. Capture date unknown. No imagery is included in application assets.

Use the user's account as evidence of the missing front-block upper-floor connection; do not claim that Maps verified its internal staircase layout. A connected implementation still needs an explicitly approximate stair arrangement, matching floor openings and height-aware traversal.

## Staircase added — 24 December 2026
The user asked for the staircase to be built. It follows the location the user gave on 3 October: the front classroom block beside the clock tower, connecting to the empty upper floors. A new search in English and Chinese found no photograph or plan of the stairwell.

| Item | Basis |
| --- | --- |
| Front block, beside the clock tower | User's account |
| Right of the tower seen from the field (west) | Confirmed by the user on 24 December 2026 |
| Position at the end of the gallery | Assumed. The model already had an unused room there |
| Two flights per storey around a narrow well, 22 risers of about 173 mm, 290 mm treads | Assumed, fitted between the existing 3.8 m floors |
| Doorways, rails, ochre dado, store beneath the stairs | Assumed, using finishes already in the block |
| Parapet at the far end of both upper corridors, shut classroom doors | Assumed. The corridor end was open and the upper rooms had no doors |

The stairs reach both upper storeys on the west side only. Upper classrooms, the east side and all other blocks remain closed. No toilets were added.
