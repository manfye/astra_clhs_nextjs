"""Render the instrumental school tune on soft stereo keys. Requires NumPy and ffmpeg.

Melody reference: https://wp.clhs.edu.my/校歌/
The historical tune is H. S. Thompson's Annie Lisle. Voicing, accompaniment and
synthesis are original to the explorer. No recorded performance or lyrics are used.
"""
from pathlib import Path
import subprocess
import numpy as np

RATE = 44100
BEAT = 60 / 78
# MIDI pitch and duration in quarter notes, in the score's B-flat major.
opening = [(70,1.5),(72,.5),(74,1.5),(72,.5),(70,1),(67,1),(67,1),(65,1)]
question = [(72,1.5),(70,.5),(69,1),(70,1),(72,3),(0,1)]
answer = [(72,1.5),(74,.5),(75,1),(69,1),(70,3),(0,1)]
bridge = [(74,1.5),(74,.5),(72,1),(72,1),(70,1.5),(70,.5),(69,1),(69,1),
          (67,1.5),(67,.5),(65,1),(70,1),(72,3),(0,1)]
melody = opening + question + opening + answer + bridge + opening + answer
chords = [(46,53,62),(43,55,58),(41,53,57),(41,57,60),
          (46,53,62),(43,55,58),(41,57,63),(46,53,62),
          (46,53,62),(38,53,57),(39,55,58),(41,57,60),
          (46,53,62),(43,55,58),(41,57,63),(46,53,62)]
assert sum(duration for _,duration in melody) == len(chords)*4
mix = np.zeros((round((len(chords)*4*BEAT+3)*RATE),2),dtype=np.float64)

def key(pitch, beat, hold, amplitude, pan):
    start = round((.15+beat*BEAT)*RATE)
    t = np.arange(min(len(mix)-start, round((hold*BEAT+.85)*RATE)))/RATE
    freq = 440*2**((pitch-69)/12)
    phase = 2*np.pi*t*freq
    strike = 1-np.exp(-t/.014)
    damp = np.exp(-t/1.5) * np.exp(-np.maximum(0,t-hold*BEAT)/.21)
    wave = np.sin(phase)+.26*np.sin(2*phase)*np.exp(-t/.55)+.11*np.sin(3.002*phase)*np.exp(-t/.30)
    voice = amplitude*wave*strike*damp
    mix[start:start+len(t)] += voice[:,None]*np.sqrt([1-pan,pan])

position = 0
for pitch,beats in melody:
    if pitch: key(pitch,position,beats*.92,.24,.54)
    position += beats
for i,(bass,third,upper) in enumerate(chords):
    key(bass,4*i,2.7,.105,.30)
    key(third,4*i+1.03,1.3,.071,.43)
    key(upper,4*i+2.06,1.4,.063,.66)
dry=mix.copy()
for delay,amount in [(.059,.095),(.113,.068),(.197,.039),(.317,.026)]:
    offset=round(delay*RATE)
    mix[offset:]+=dry[:-offset,::-1]*amount
output=Path(__file__).resolve().parents[1]/'blender/game/audio/school-anthem.mp3'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2','-i','pipe:0',
                '-codec:a','libmp3lame','-q:a','5','-metadata','title=Chung Ling school anthem – soft keys',
                str(output)],input=mix.astype('<f4').tobytes(),check=True)
