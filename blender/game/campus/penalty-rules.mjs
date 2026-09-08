// Generated from src/components/penalty-rules.ts. Run scripts/export-game-navigation.mjs.
export function judgePenalty(x, height, keeperX) {
    if (Math.abs(x) > 3.55)
        return 'Wide!';
    if (height > 2.33)
        return 'Over the bar!';
    if (Math.abs(x - keeperX) < .95 && height < 2.15)
        return 'Saved!';
    return 'Goal!';
}
export function shotDuration(power) { return 1.35 - Math.max(20, Math.min(100, power)) * .006; }
/** The stationary ball is 11 m in front of the eastern goal. */
export function nearPenaltyBall(x, z) { return Math.hypot(x - 48, z + 164) <= 7; }
