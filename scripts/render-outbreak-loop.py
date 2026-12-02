"""Render the original Zombie Escape soundtrack with NumPy and ffmpeg."""
from pathlib import Path
import subprocess

import numpy as np

RATE = 44100
BEAT = 60 / 82
BARS = [(38, 57, 65), (38, 60, 64), (34, 53, 62), (33, 55, 61),
        (38, 57, 65), (38, 60, 67), (34, 57, 64), (33, 55, 61)]
samples = round(len(BARS) * 4 * BEAT * RATE)
mix = np.zeros((samples, 2))


def note(pitch, beat, hold, amplitude, pan, *, attack=.035, release=.35):
    start = round(beat * BEAT * RATE)
    t = np.arange(round((hold * BEAT + 6 * release) * RATE)) / RATE
    phase = 2 * np.pi * (440 * 2 ** ((pitch - 69) / 12)) * t
    envelope = (1 - np.exp(-t / attack)) * np.exp(-np.maximum(0, t - hold * BEAT) / release)
    wave = np.sin(phase) + .18 * np.sin(2.003 * phase) + .06 * np.sin(3.01 * phase)
    voice = (wave * envelope * amplitude)[:, None] * np.sqrt([1 - pan, pan])
    end = min(len(voice), samples - start)
    mix[start:start + end] += voice[:end]
    mix[:len(voice) - end] += voice[end:]


for bar, (root, middle, high) in enumerate(BARS):
    beat = bar * 4
    note(root, beat, 3.55, .085, .50, attack=.28, release=.30)
    note(middle, beat, 3.60, .035, .26, attack=.45, release=.47)
    note(high, beat + 1.5, 1.75, .034, .76, attack=.30, release=.50)
    for step in (0, 2.5):
        note(root - 5, beat + step, .09, .10, .50, attack=.021, release=.14)
    note(high + 12, beat + 3, .12, .024, .63, release=.20)

dry = mix.copy()
for delay, amount in ((.11, .13), (.19, .075), (.31, .035)):
    mix += np.roll(dry[:, ::-1], round(delay * RATE), axis=0) * amount

output = Path(__file__).resolve().parents[1] / 'blender/game/audio/outbreak-loop.mp3'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2',
                '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-q:a', '5',
                '-metadata', 'title=Zombie Escape – campus night loop', str(output)],
               input=mix.astype('<f4').tobytes(), check=True)
