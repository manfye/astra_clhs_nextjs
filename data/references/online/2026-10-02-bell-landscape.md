# Bell courtyard landscape correction — 2 October 2026

Inspected [Photo 6246609815967221692 y.jpg](https://en.wikipedia.org/wiki/File:Photo_6246609815967221692_y.jpg), Foryou42686, file-page date 21 June 2025, CC0. The metadata describes a clock tower, but direct visual inspection of its 960 × 637 preview shows the **bell monument**. Do not use the caption alone to associate this photograph with the clock facade.

Visible evidence: open-frame gold bell, circular stepped base, bare soil, curved brick paths, sparse clipped hedges with exposed stems, mature trees and white/yellow building behind. Current model positions and dimensions are not measured from this image. The photograph is reference-only, not redistributed as an application texture.

## Supersedes earlier landscaping interpretation

The broad rectangular terrace and the two added front benches from the earlier courtyard pass were interpretive. This newer photograph provides stronger evidence. They are replaced by an approximate circular soil bed, curved paved path, open central crossing and low sparse hedges. These hedge counts, radii, path widths and gaps remain inferred. Original base-model benches behind the bell are retained; a single photo does not establish whether they should be removed. Existing bell location, base, interaction and tree positions are unchanged.

The circular garden is still a simplification of the photographed path network; it is not a verified landscape plan. Nearby building window rhythm, yellow vertical accents, mural and mature tree character remain visible mismatches to address using corroborating views. This correction makes the landscaping more photo-supported but does not establish whole-campus realism.

## Implementation and local verification

- Shared garden radii, ground height and hedge collisions: `data/courtyard-studies.mjs`.
- Soil grain, curved paving, instanced twig stems and individual small leaf clusters: `blender/game/campus-courtyards.mjs`.
- Updated regression checks explicitly require the unsupported front benches to be gone, hedge collision, preserved bell approach, and original ground height outside the circular garden.
- Typecheck, navigation suite, viewer suite, detailed game-campus routes and production build passed. Browser desktop and 390 × 844 review checked the overview and walking controls; automated interaction checks passed and the new route test reaches the bell approach. Live ringing was not revalidated in this pass. These are local checks, not deployment or physical-device proof.

Capture date is unverified; the June 2025 file-page date is not treated as proof of present-day condition. See the [photo date audit](2026-10-02-photo-date-audit.md).
