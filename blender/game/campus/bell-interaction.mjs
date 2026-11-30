// Generated from src/components/bell-interaction.ts. Run scripts/export-game-navigation.mjs.
/** A user-triggered synthesized chime; no recording or autoplay. */
export function bellInteraction(pivot, notify, playChime) {
    let context = null, disposed = false, elapsed = 6, lastStrike = -Infinity;
    const voices = new Set();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function ring() {
        if (disposed || performance.now() - lastStrike < 400)
            return;
        lastStrike = performance.now();
        elapsed = 0;
        notify('Ringing…');
        if (playChime) {
            playChime();
            return;
        }
        try {
            context ??= new AudioContext();
            const audio = context;
            void audio.resume().then(() => {
                if (disposed)
                    return;
                if (audio.state !== 'running') {
                    notify('Bell swinging. Sound is unavailable.');
                    return;
                }
                const now = audio.currentTime;
                // Inharmonic partials and independent decays create a bronze-bell timbre.
                for (const [ratio, volume, decay] of [[1, .16, 4.5], [2.4, .07, 3.1], [3, .045, 2.5], [4.2, .025, 1.6], [5.4, .015, 1]]) {
                    const oscillator = audio.createOscillator(), gain = audio.createGain();
                    oscillator.type = 'sine';
                    oscillator.frequency.value = 390 * ratio;
                    gain.gain.setValueAtTime(.0001, now);
                    gain.gain.exponentialRampToValueAtTime(volume, now + .008);
                    gain.gain.exponentialRampToValueAtTime(.0001, now + decay);
                    oscillator.connect(gain);
                    gain.connect(audio.destination);
                    voices.add(oscillator);
                    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
                    oscillator.start(now);
                    oscillator.stop(now + decay + .05);
                }
            }).catch(() => { if (!disposed)
                notify('Bell swinging. Sound is unavailable.'); });
        }
        catch {
            notify('Bell swinging. Sound is unavailable.');
        }
    }
    return { ring, update(dt) { if (elapsed >= 6)
            return; elapsed = Math.min(elapsed + dt, 6); pivot.rotation.z = Math.sin(elapsed * 8) * (reduced.matches ? .018 : .18) * Math.exp(-elapsed * .8); if (elapsed === 6) {
            pivot.rotation.z = 0;
            notify('');
        } }, dispose() { disposed = true; for (const voice of voices) {
            voice.onended = null;
            voice.stop();
            voice.disconnect();
        } voices.clear(); void context?.close(); pivot.rotation.z = 0; } };
}
