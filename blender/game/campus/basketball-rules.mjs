// Generated from src/components/basketball-rules.ts. Run scripts/export-game-navigation.mjs.
export const BASKET_X = -13.34, BASKET_Z = -9, BASKET_Y = 3.05, SHOOT_X = -6.3;
const gravity = 9.81, releaseHeight = 1.8, verticalSpeed = 5.9;
export function threePointShot(aim, power) {
    const offset = Math.max(-1.5, Math.min(1.5, aim));
    const speed = 5 + Math.max(30, Math.min(100, power)) * .04;
    const crossing = (verticalSpeed + Math.sqrt(verticalSpeed ** 2 - 2 * gravity * (BASKET_Y - releaseHeight))) / gravity;
    const distance = SHOOT_X - speed * crossing - BASKET_X;
    const made = Math.hypot(distance, offset) < .15;
    return { crossing, made, message: made ? 'Swish! +3' : Math.abs(offset) > .15 ? 'Off target' : distance > 0 ? 'Too short' : 'Too strong', position(t) { return { x: SHOOT_X - speed * t, y: releaseHeight + verticalSpeed * t - .5 * gravity * t * t, z: BASKET_Z + offset * t / crossing }; } };
}
