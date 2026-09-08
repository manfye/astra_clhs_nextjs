// Generated from src/components/mirror-dwell.ts. Run scripts/export-game-navigation.mjs.
/** Require one uninterrupted look; time away never counts toward the next visit. */
export class MirrorDwell {
    started = null;
    reset() { this.started = null; }
    update(looking, now) {
        if (!looking) {
            this.reset();
            return false;
        }
        this.started ??= now;
        return now - this.started >= 3000;
    }
}
