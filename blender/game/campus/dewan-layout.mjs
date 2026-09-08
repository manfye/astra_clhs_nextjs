// Generated from src/components/dewan-layout.ts. Run scripts/export-game-navigation.mjs.
export const dewanObstacles = [
    { x: 0, z: 22, w: 4.6, d: .35 }, // Mirror partition: approach from the front, pass left or right.
    { x: 0, z: 17, w: 4.6, d: .25 },
    { x: -8.6, z: 17, w: 6.8, d: .25 }, { x: 8.6, z: 17, w: 6.8, d: .25 },
    { x: -5.3, z: 22, w: .25, d: 10 }, { x: 5.3, z: 22, w: .25, d: 10 },
    { x: 0, z: -23, w: 23.5, d: 6 }, // Raised stage remains a solid obstacle.
    { x: -9.8, z: 13.5, w: 2.5, d: 3 }, { x: 9.8, z: 13.5, w: 2.5, d: 3 },
];
export function entersDewan(x, z) { return Math.abs(x - 7) < 2 && z >= -109.3 && z < -107.5; }
export function exitsDewan(x, z) { return Math.abs(x) < 2 && z > 25.9; }
export const hallOrigin = { x: 7, z: -78 };
export const hallCuts = [{ minX: -5.3, maxX: 19.3, minZ: -95.2, maxZ: -50.7 }, { minX: 1.5, maxX: 12.5, minZ: -109, maxZ: -94.8 }];
export function campusHallPosition(x, z) { return { x: 7 - x, z: -78 - z }; }
export function inCampusHall(x, z) { return hallCuts.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ); }
export function validCampusHall(x, z) {
    const p = campusHallPosition(x, z);
    if (p.z > 24.7)
        return Math.abs(p.x) < 2.35;
    return Math.abs(p.x) < (p.z > 17 ? 5.05 : 11.65) && p.z > -26 &&
        !dewanObstacles.some(o => (Math.abs(p.x - o.x) < o.w / 2 + .22 && Math.abs(p.z - o.z) < o.d / 2 + .22));
}
// Clip convex triangle fragments to the outside of an axis-aligned rectangle.
export function subtractRect(poly, r) {
    const clip = (points, axis, value, less) => {
        const out = [];
        for (let i = 0; i < points.length; i++) {
            const a = points[i], b = points[(i + 1) % points.length], ia = less ? a[axis] <= value : a[axis] >= value, ib = less ? b[axis] <= value : b[axis] >= value;
            if (ia)
                out.push(a);
            if (ia !== ib) {
                const t = (value - a[axis]) / (b[axis] - a[axis]);
                out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
            }
        }
        return out;
    };
    const mid = clip(clip(poly, 0, r.minX, false), 0, r.maxX, true);
    return [clip(poly, 0, r.minX, true), clip(poly, 0, r.maxX, false), clip(mid, 1, r.minZ, true), clip(mid, 1, r.maxZ, false)].filter(p => p.length >= 3);
}
