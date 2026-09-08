// Generated from src/components/bell-proximity.ts. Run scripts/export-game-navigation.mjs.
/** Horizontal interaction range around the bell courtyard, in campus metres. */
export function nearBell(x, z) { return Math.hypot(x + 30, z + 70) <= 9; }
