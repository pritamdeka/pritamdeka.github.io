"""Generate a soft ambient bed for the launch reel (original, synthesised, no licensing issues).
Usage: python music.py out.wav [seconds]"""
import sys, wave
import numpy as np

SR = 44100
dur = float(sys.argv[2]) if len(sys.argv) > 2 else 36.5
n = int(SR * dur)
t = np.arange(n) / SR
mix = np.zeros(n)

def hz(midi): return 440.0 * 2 ** ((midi - 69) / 12)

# Am - F - C - G, 8 s per chord (looping), voiced low and warm
chords = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]
bar = 8.0
for i in range(int(dur / bar) + 1):
    start = i * bar
    notes = chords[i % 4]
    for m in notes:
        f = hz(m)
        seg = (t >= start) & (t < start + bar + 1.5)
        tt = t[seg] - start
        env = np.minimum(tt / 2.0, 1.0) * np.exp(-np.maximum(tt - bar, 0) * 2.2)
        tone = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt + 0.3)
                + 0.12 * np.sin(2 * np.pi * 3 * f * tt)) * 0.55
        tone += 0.25 * np.sin(2 * np.pi * (f * 1.004) * tt)  # slight detune for width
        mix[seg] += tone * env * 0.11
    # gentle sub bass on the root
    seg = (t >= start) & (t < start + bar)
    tt = t[seg] - start
    mix[seg] += np.sin(2 * np.pi * hz(notes[0] - 12) * tt) * np.minimum(tt / 1.5, 1) * 0.10

# soft pluck arpeggio, one note every 0.5 s, in the chord tones an octave up
rng = np.random.default_rng(7)
step = 0.5
for k in range(int(dur / step)):
    s = k * step + 1.0
    if s > dur - 3: break
    chord = chords[int(s // bar) % 4]
    m = chord[[0, 1, 2, 1][k % 4]] + 12 + (12 if k % 8 >= 6 else 0)
    f = hz(m)
    idx = int(s * SR)
    L = int(1.4 * SR)
    tt = np.arange(L) / SR
    pluck = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 3.2) + 0.2 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt * 5)
    end = min(idx + L, n)
    mix[idx:end] += pluck[: end - idx] * 0.055 * (0.8 + 0.4 * rng.random())

# simple feedback echo for space
def echo(x, delay, fb):
    d = int(delay * SR); y = x.copy()
    for i in range(d, len(y)): y[i] += y[i - d] * fb
    return y
mix = echo(mix, 0.37, 0.32)
mix = echo(mix, 0.61, 0.22)

# gentle one-pole low-pass to keep it soft
a = 0.18
y = np.zeros_like(mix)
for i in range(1, n): y[i] = y[i - 1] + a * (mix[i] - y[i - 1])
mix = y

# fades and normalise to a quiet peak
mix *= np.minimum(t / 2.0, 1) * np.minimum((dur - t) / 3.0, 1).clip(0, 1)
mix = mix / np.max(np.abs(mix)) * 0.5
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("wrote", sys.argv[1])
