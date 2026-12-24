"""Makes every sound effect from scratch (no samples). Needs numpy, scipy, ffmpeg.  python3 tools/make_sounds.py"""
import numpy as np, json, subprocess, pathlib
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
SR = 44100; OUT = pathlib.Path(__file__).parent.parent / 'audio/sfx'; R = np.random.default_rng(7)
T = lambda d: np.arange(int(SR * d)) / SR
noise = lambda d: R.standard_normal(int(SR * d))
def band(x, lo, hi, n=2): return sosfilt(butter(n, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)
def low(x, f, n=2): return sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x)
def high(x, f, n=2): return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)
def ramp(d, pts):  # [(time, value)...]
    return np.interp(T(d), [p[0] for p in pts], [p[1] for p in pts])
def osc(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mix(d, *parts):
    y = np.zeros(int(SR * d))
    for at, x in parts:
        i = int(at * SR); n = min(len(x), len(y) - i)
        if n > 0: y[i:i + n] += x[:n]
    return y
def modal(d, f0, ratios, decay, amps=None):  # struck metal, wood, glass
    t = T(d); y = np.zeros(len(t))
    for k, r in enumerate(ratios): y += (amps[k] if amps else 1 / (1 + k * .5)) * np.sin(2 * np.pi * f0 * r * t + R.random() * 6) * np.exp(-t * decay * (1 + .35 * k))
    return y * np.minimum(1, t / .0008)
METAL = [1, 1.58, 2.24, 2.92, 3.46, 4.1, 5.43, 6.79]
def room(x, wet=.12, d=.25):
    ir = noise(d) * np.exp(-T(d) * 22); ir /= np.sqrt((ir ** 2).sum()); y = np.zeros(len(x) + len(ir) - 1); y[:len(x)] = x
    return y + wet * low(fftconvolve(x, ir), 5000)
def throat(src, f, blocks=256):
    """Runs a buzz through moving mouth resonances. f: list of (track, bandwidth, gain)."""
    y = np.zeros(len(src))
    for track, bw, g in f:
        zi = np.zeros(2); out = np.empty(len(src)); r = np.exp(-np.pi * bw / SR)
        for i in range(0, len(src), blocks):
            c = 2 * r * np.cos(2 * np.pi * track[min(i, len(track) - 1)] / SR)
            out[i:i + blocks], zi = lfilter([1 - r], [1, -c, r * r], src[i:i + blocks], zi=zi)
        y += g * out / (np.abs(out).max() + 1e-9)
    return y
def flaps(d, f0, jitter, shimmer):  # uneven pulses, like a real windpipe flapping
    y = np.zeros(int(SR * d)); t = 0
    while t < d - .002:
        f = np.interp(t / d, np.linspace(0, 1, len(f0)), f0) * (1 + jitter * R.standard_normal())
        i = int(t * SR); n = min(int(SR * .006), len(y) - i); k = np.arange(n) / SR
        y[i:i + n] += (1 + shimmer * R.standard_normal()) * np.exp(-k * 900) * np.sin(np.pi * np.minimum(1, k / .0012))
        t += 1 / max(28, f)
    return y
def burp(d, f0, jit, m1, m2, wob):
    src = flaps(d, f0, jit, .45); src = src - low(src, 25)
    gate = 1 - wob * np.clip(low(noise(d), 17, 1) * 14, 0, 1)
    breath = band(noise(d), 300, 2600) * .05 * (.4 + np.abs(low(src, 60)) * 8)
    e = ramp(d, [(0, 0), (.02, 1), (d * .3, .85), (d * .72, .9), (d * .93, .35), (d, 0)])
    m = lambda pts: np.interp(np.linspace(0, 1, int(SR * d)), np.linspace(0, 1, len(pts)), pts)
    y = throat(src + breath, [(m(m1), 95, 1), (m(m2), 130, .62), (m([2500, 2350, 2500]), 220, .2), (m([3400, 3300]), 300, .08), (m([190, 170]), 80, .45)])
    return room(np.tanh(y * gate * e * 2.2), .08)
def giggle(f0, n):
    y = np.zeros(int(SR * (n * .15 + .3)))
    for i in range(n):
        d = .105; f = f0 * (1.16 - .05 * i) * (1 + .03 * R.standard_normal()); p = f * ramp(d, [(0, 1.08), (d, .86)])
        s = np.sign(osc(p)) * .25 + osc(p) + .5 * osc(p * 2) + .22 * osc(p * 3); s = s * ramp(d, [(0, 0), (.015, 1), (d * .6, .8), (d, 0)])
        k = lambda v: np.full(len(s), v); v = throat(s, [(k(950), 130, 1), (k(1750), 160, .5), (k(3300), 260, .2)])
        h = band(noise(.05), 900, 5000) * np.hanning(int(SR * .05)) * .13
        y += mix(len(y) / SR, (i * .15 + .04, v * (1 - .1 * i)), (i * .15, h))
    return room(y, .1)
def clank(f, d=.5, dec=9): return mix(d, (0, modal(d, f, METAL, dec)), (0, band(noise(.02), 1500, 9000) * np.exp(-T(.02) * 250) * 1.4))
def thud(f=90, d=.3): return osc(f * (1 + 1.6 * np.exp(-T(d) * 45))) * np.exp(-T(d) * 14)
def prop(d, rate):  # rate(t) = blade passes per second. Whump of air + small motor.
    ph = np.cumsum(rate) / SR; blade = np.exp(-((ph % 1) - .3) ** 2 / .018); alt = 1 + .22 * np.sin(np.pi * np.floor(ph) + .3)
    air = band(noise(d), 90, 900) * blade * alt * 1.3 + band(noise(d), 900, 4200) * blade ** 2 * .32
    beat = osc(rate) * .38 + osc(rate * 2) * .24 + osc(rate * 3) * .1
    motor = low(np.sign(osc(rate * 7.02)) * .06 + osc(rate * 14.1) * .05, 2600) * (1 + .3 * blade)
    return (air + beat + motor) * np.clip(rate / 20, .15, 1)
def bubble(f, d): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.5 * t / d)) / SR) * np.exp(-t * 26) * np.minimum(1, t / .003)
def grains(d, n, lo, hi, dec, front=1.):  # crunching and crackling
    y = np.zeros(int(SR * d))
    for _ in range(n):
        at = d * .9 * R.random() ** front; g = .03; f = np.exp(R.uniform(np.log(lo), np.log(hi)))
        y += mix(d, (at, band(noise(g), f * .7, f * 1.5) * np.exp(-T(g) * dec) * R.random() ** 1.5 * 2))
    return y

S = {}
S['burp1'] = lambda: burp(.62, [88, 104, 92, 70, 58], .12, [420, 720, 640, 430], [950, 1180, 1050, 820], .55)
S['burp2'] = lambda: burp(.85, [70, 96, 84, 90, 62, 48], .16, [380, 640, 760, 560, 380], [880, 1150, 1240, 980, 760], .7)
S['burp3'] = lambda: burp(.45, [110, 128, 98, 80], .1, [450, 800, 520], [1000, 1300, 900], .4)
S['bigburp'] = lambda: mix(1.7, (0, burp(1.55, [52, 74, 60, 66, 52, 58, 40, 34], .17, [340, 620, 700, 540, 620, 420, 330], [780, 1050, 1150, 900, 1000, 800, 680], .75)), (0, thud(48, .5) * .4))
S['propup'] = lambda: prop(.9, ramp(.9, [(0, 3), (.9, 24)])) * ramp(.9, [(0, .1), (.5, .9), (.86, 1), (.9, 0)])
def proploop():
    d = 2.; f = .1; x = prop(d + f, np.full(int(SR * (d + f)), 24.)); n = int(SR * f); k = np.sin(np.linspace(0, np.pi / 2, n))
    y = x[:int(SR * d)].copy(); y[:n] = y[:n] * k + x[int(SR * d):int(SR * d) + n] * np.cos(np.linspace(0, np.pi / 2, n)); return y
S['proploop'] = proploop
S['propdown'] = lambda: prop(1., ramp(1., [(0, 24), (1, 2)])) * ramp(1., [(0, 1), (.6, .6), (1, 0)])
def screw():  # little electric screwdriver
    d = .42; f = ramp(d, [(0, 60), (.08, 190), (.3, 165), (d, 110)]); return low(np.sign(osc(f)) * .5 + osc(f * 6.1) * .35, 4200) * ramp(d, [(0, 0), (.03, 1), (.32, .9), (d, 0)]) * (1 + .4 * osc(np.full(int(SR * d), 31.))) + band(noise(d), 2000, 6000) * .07
S['screw'] = screw
S['pop'] = lambda: room(mix(.75, (0, clank(620, .3, 16)), (.05, clank(940, .3, 14) * .7), (.11, clank(1310, .35, 12) * .6), (.2, clank(1720, .3, 14) * .35), (.27, clank(1500, .3, 16) * .2)), .15)
S['part'] = lambda: room(mix(.32, (0, modal(.3, 1850, [1, 2.76, 5.4, 8.9], 15, [1, .5, .22, .08])), (0, high(noise(.006), 4000) * .4)), .1)
S['bonk'] = lambda: room(mix(.8, (0, thud(75, .3) * 1.5), (0, clank(270, .75, 6)), (.09, clank(410, .5, 10) * .3)), .15)
S['clang'] = lambda: room(mix(1.4, (0, thud(55, .4) * 1.6), (0, clank(150, 1.3, 3)), (.02, clank(233, 1.2, 4) * .7)), .22)
def zap():
    d = .85; g = np.zeros(int(SR * d)); t = 0
    while t < d * .92: i = int(t * SR); n = int(SR * R.uniform(.002, .007)); g[i:i + n] = R.uniform(.4, 1); t += R.exponential(.009) + .002
    arc = high(noise(d), 1400) * g + band(noise(d), 300, 1200) * g * .5; hum = np.tanh(3 * osc(np.full(len(g), 100.))) * .22 * (low(g, 30) * 3)
    return room((arc * .7 + hum) * ramp(d, [(0, 1), (.5, .8), (d, 0)]) + mix(d, (0, band(noise(.03), 800, 9000) * np.exp(-T(.03) * 120) * 2)), .12)
S['zap'] = zap
S['boost'] = lambda: (lambda d=.95: band(noise(d), 120, 900) * ramp(d, [(0, 0), (.05, 1), (.4, .7), (d, 0)]) + band(noise(d), 1200, 5000) * .3 * ramp(d, [(0, 0), (.08, 1), (.5, .3), (d, 0)]) + low(np.sign(osc(ramp(d, [(0, 55), (.35, 150), (d, 90)]))), 700) * .35 * ramp(d, [(0, 0), (.04, 1), (d, 0)]))()
S['punch'] = lambda: mix(.6, (0, thud(120, .12) * .8), (0, band(noise(.55), 400, 3500) * ramp(.55, [(0, 0), (.03, 1), (.2, .5), (.55, 0)])), (0, osc(ramp(.5, [(0, 500), (.5, 1500)])) * .06 * ramp(.5, [(0, 1), (.5, 0)])))
def slurp():
    d = .62; b = np.clip(low(noise(d), 42, 1) * 11, 0, 1); x = band(noise(d), 500, 4200) * (.25 + b)
    k = ramp(d, [(0, 700), (d, 2100)]); return throat(x, [(k, 160, 1), (k * 1.9, 260, .5)]) * ramp(d, [(0, 0), (.08, .8), (.45, 1), (d, 0)]) + mix(d, *[(R.uniform(.05, .5), bubble(R.uniform(350, 800), .06) * .3) for _ in range(9)])
S['juice'] = lambda: mix(.95, (0, slurp()), (.68, bubble(210, .12) * 1.5), (.83, bubble(180, .1)))
S['ice'] = lambda: mix(.6, (0, grains(.2, 26, 900, 6500, 170, 1.6)), (.2, grains(.16, 16, 800, 5000, 190, 1.5) * .7), (.4, bubble(230, .11) * .9))
S['crunch'] = lambda: room(mix(.8, (0, thud(70, .3) * 1.2), (0, grains(.65, 80, 250, 4500, 110, 2.2) * 1.1), (0, modal(.2, 310, [1, 1.7, 2.6], 30) * .5)), .12)
S['giant'] = lambda: (lambda d=1.3: low(np.sign(osc(ramp(d, [(0, 45), (d, 105)]))) * .5, 480) * (1 + .35 * osc(np.full(int(SR * d), 11.))) * ramp(d, [(0, 0), (.2, 1), (1.1, 1), (d, 0)]) + band(noise(d), 60, 260) * ramp(d, [(0, 0), (1, .9), (d, 0)]) + osc(ramp(d, [(0, 160), (d, 520)])) * .16 * ramp(d, [(0, 0), (.9, 1), (d, 0)]))()
S['off'] = lambda: mix(1.5, (0, clank(2400, .05, 90) * .7), (.05, (lambda d=1.4: (low(np.sign(osc(420 * np.exp(-T(d) * 2.6) + 22)), 1500) * .45 + osc(840 * np.exp(-T(d) * 2.6) + 40) * .2) * ramp(d, [(0, 1), (.9, .7), (d, 0)]))()))
S['on'] = lambda: mix(.9, (0, clank(2000, .05, 90) * .6), (.04, (lambda d=.7: (low(np.sign(osc(ramp(d, [(0, 40), (d, 330)]))), 1300) * .3 + osc(ramp(d, [(0, 80), (d, 660)])) * .3) * ramp(d, [(0, 0), (.4, 1), (d, 0)]))()), (.68, modal(.22, 1320, [1, 2], 14)))
S['no'] = lambda: mix(.5, *[(a, low(np.sign(osc(np.full(int(SR * .17), f))), 1100) * ramp(.17, [(0, 0), (.01, 1), (.14, 1), (.17, 0)])) for a, f in ((0, 165.), (.22, 124.))])
def honk(f, d): return throat(sum(np.sign(osc(np.full(int(SR * d), f * k))) for k in (1, 1.26)), [(np.full(int(SR * d), v), 160, g) for v, g in ((520, 1), (1300, .7), (2600, .3))]) * ramp(d, [(0, 0), (.02, 1), (d - .04, 1), (d, 0)])
S['alert'] = lambda: room(mix(.6, (0, honk(330., .16)), (.23, honk(330., .28))), .1)
S['boing'] = lambda: (lambda d=.75: (osc(ramp(d, [(0, 130), (.1, 260), (d, 190)]) * (1 + .32 * np.exp(-T(d) * 4) * np.sin(2 * np.pi * 17 * T(d)))) + .35 * osc(ramp(d, [(0, 390), (.1, 780), (d, 570)]) * (1 + .32 * np.exp(-T(d) * 4) * np.sin(2 * np.pi * 17 * T(d))))) * np.exp(-T(d) * 5))()
S['freeze'] = lambda: room(mix(1.2, (0, high(noise(.7), 2500) * ramp(.7, [(0, 0), (.1, .35), (.7, 0)])), (.1, grains(.8, 45, 2500, 11000, 160, .8) * .8), *[(R.uniform(.1, .7), modal(.4, R.uniform(2200, 5200), [1, 2.7], 14) * .25) for _ in range(12)]), .25)
S['stomp'] = lambda: room(mix(1.1, (0, thud(42, .7) * 2.2), (0, low(noise(.6), 420) * np.exp(-T(.6) * 7) * 1.6), (.05, grains(.7, 40, 150, 1800, 80, 1.6) * .6)), .15)
S['bubble'] = lambda: mix(.9, *[(i * .06 + R.uniform(0, .03), bubble(R.uniform(260, 900), .13) * R.uniform(.4, 1)) for i in range(12)])
S['shrink'] = lambda: (lambda d=.9: (osc(1500 * np.exp(-T(d) * 1.9) * (1 + .025 * np.sin(2 * np.pi * 7 * T(d)))) + band(noise(d), 900, 3000) * .05) * ramp(d, [(0, 0), (.04, 1), (.75, .8), (d, 0)]))()
S['magnet'] = lambda: (lambda d=1.2: (np.tanh(2.5 * osc(np.full(int(SR * d), 60.))) * .4 + osc(ramp(d, [(0, 120), (d, 240)])) * .4) * (1 + .5 * osc(ramp(d, [(0, 5), (d, 16)]))) * ramp(d, [(0, 0), (.15, 1), (.9, 1), (d, 0)]))()
S['kick'] = lambda: mix(.35, (0, thud(105, .22) * 1.3), (0, band(noise(.05), 500, 3000) * np.exp(-T(.05) * 90)), (0, modal(.25, 240, [1, 1.5], 24) * .4))
def cheer():
    d = 1.9; y = np.zeros(int(SR * d))
    for _ in range(16):
        f = R.uniform(230, 480) * ramp(d, [(0, .85), (.35, 1.25), (d, .95)]) * (1 + .02 * np.sin(2 * np.pi * R.uniform(4, 7) * T(d) + R.random() * 6)); s = sum(osc(f * k) / k for k in (1, 2, 3, 4)); a = R.uniform(700, 1000)
        y += np.roll(throat(s, [(np.full(len(s), a), 150, 1), (np.full(len(s), a * 1.7), 200, .5)]), int(R.uniform(0, .12) * SR)) * R.uniform(.5, 1)
    y = y / 6 + band(noise(d), 800, 4500) * .35
    claps = mix(d, *[(R.uniform(.1, 1.7), band(noise(.02), 900, 3500) * np.exp(-T(.02) * 220) * R.uniform(.5, 1.6)) for _ in range(70)])
    return room(y * ramp(d, [(0, 0), (.2, 1), (1.1, .8), (d, 0)]) + claps * ramp(d, [(0, 0), (.3, 1), (d, .2)]), .2)
S['cheer'] = cheer
S['whistle'] = lambda: (lambda d=.6: (osc(2650 + 160 * np.sign(np.sin(2 * np.pi * 34 * T(d)))) * .7 + band(noise(d), 2200, 3500) * .35) * ramp(d, [(0, 0), (.02, 1), (.5, 1), (d, 0)]))()
S['giggle1'] = lambda: giggle(370, 5)
S['giggle2'] = lambda: giggle(440, 4)
S['splat'] = lambda: mix(.35, (0, low(noise(.2), 1400) * np.exp(-T(.2) * 30) * 1.3), (.02, bubble(300, .1)), (.07, bubble(480, .08) * .6))
S['tada'] = lambda: room(mix(1.5, *[(a, modal(1.1, f, [1, 2.0, 3.01, 4.1], 5, [1, .4, .15, .06]) * .5) for a, f in ((0, 523.25), (.11, 659.25), (.22, 783.99), (.33, 1046.5), (.33, 659.25), (.33, 783.99))]), .25)
S['chime'] = lambda: room(mix(1.2, *[(i * .09, modal(.8, f, [1, 2.76, 5.4], 6, [1, .25, .08]) * .6) for i, f in enumerate((783.99, 987.77, 1174.66, 1567.98))]), .25)
S['cry'] = lambda: mix(.7, *[(a, (lambda d=.26: osc(ramp(d, [(0, 900), (.08, 1250), (d, 700)]) * (1 + .03 * np.sin(2 * np.pi * 28 * T(d)))) * ramp(d, [(0, 0), (.03, 1), (d, 0)]))()) for a in (0, .32)])

S['kaboom'] = lambda: room(mix(2., (0, thud(38, 1.1) * 2.4), (0, low(noise(1.7), 900) * np.exp(-T(1.7) * 3.4) * 1.9), (0, high(noise(.12), 1200) * np.exp(-T(.12) * 40)), *[(R.uniform(.25, 1.4), clank(R.uniform(500, 1800), .3, 14) * R.uniform(.1, .35)) for _ in range(14)]), .3)

S['veg'] = lambda: mix(.62, *[(a, grains(.13, n, 1100, 7500, 210, 1.8) * g + mix(.13, (0, thud(190, .06) * .35))) for a, n, g in ((0, 30, 1.), (.19, 22, .7), (.35, 18, .55))], (.5, bubble(230, .1) * .8))

def write(item):
    name, x = item; x = high(x, 28); x = x / np.abs(x).max(); rms = np.sqrt((x ** 2).mean()); g = min(.9, .19 / rms); x = np.tanh(x * g * 1.15)
    if name != 'proploop': n = int(SR * .008); x[-n:] *= np.linspace(1, 0, n)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', OUT / f'{name}.mp3'], input=x.astype('<f4').tobytes(), check=True)
    return name, len(x) / SR, np.abs(x).max()
OUT.mkdir(parents=True, exist_ok=True)
made = [(k, f()) for k, f in S.items()]
with ThreadPoolExecutor(4) as ex:
    for n, d, p in ex.map(write, made): print(f'{n} {d:.2f}s peak {p:.2f}', end=' | ')
print()
(OUT.parent / 'list.json').write_text(json.dumps({'sfx': sorted(S)}) + '\n')
