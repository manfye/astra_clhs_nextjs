# Chung Ling campus explorer

Build an interactive Three.js reconstruction of Chung Ling High School, Penang (SMJK Chung Ling), not the Butterworth or adjacent private school. Stack: Next.js App Router, TypeScript, Three.js.

## Working conventions
- Deliver school models as compressed GLBs. Register each viewer asset in `scripts/campus-runtime-assets.json` and verify its packaged form with `npm run test:performance`.
- On this Mac, request approval for a host-side Blender run from Codex before starting a background export. Blender 5.2.1 crashed during Metal detection inside the sandbox on 29 November 2026. The same export completed outside it. For ordinary viewer development and builds, reuse the checked-in web assets.
- Read `.impeccable.md` for the approved realistic explorer direction.
- Keep geospatial inputs in `data/`; preserve OpenStreetMap attribution and source IDs.
- Never describe inferred heights, roofs, trees or building names as surveyed or verified.
- Interior and bell source notes: `data/references/README.md`. Standalone interior studies remain available; two mapped academic wings also contain connected approximate ground-floor rooms. Do not assert surveyed room layouts or exact measurements. Keep the user photos outside `public/`.
- User references: https://www.youtube.com/watch?v=wZRuvPmXPZk and https://www.youtube.com/watch?v=HtOKhpxznxc .
- Keep geometry generation separate from interface components. Dispose GPU resources and listeners on unmount.
- Walking changes must also pass `npm run test:navigation`; preserve real door openings and collision boundaries. Only the west side of the front block has walkable upper corridors, reached by the stairs beside the clock tower (`data/front-stair-study.mjs`). Other upper floors stay inaccessible until they have stairs and floor collision.
- Verify changes with `npm run typecheck`, `npm run build`, and browser interaction when rendering changes.
- No deployment is configured. Local browser verification does not prove deployment.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
