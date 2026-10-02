# Optional Doodle mode

Added Scene style (Realistic / Doodle) to campus Settings & help and both standalone interior studies. The choice persists across pages when local storage is available. Realistic is the fresh-session default.

A shared postprocess renders charcoal outlines, static crosshatching and warm paper grain. Geometry, source claims and movement remain unchanged. Realistic bypasses the extra pass; disabling releases the render target. Targets follow drawing-buffer resizing and resources/listeners are disposed on page exit. Doodle adds one full-screen pass and a multisampled render target; no mobile FPS improvement is claimed.

Validation: typecheck, production build, viewer suite, navigation suite and diff whitespace check passed. Focused Doodle checks cover bypass, two passes, resize, toggling and disposal. Codex browser verified library Realistic/Doodle switching, saved preference in locker and main campus, clock tower rendering, and 390 × 844 library/control layout. No browser warning/error logs observed during desktop rendering. Screenshots: 2026-10-02-library-doodle.png and 2026-10-02-campus-doodle.png. Local verification only.
