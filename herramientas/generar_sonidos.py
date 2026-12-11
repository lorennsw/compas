# Genera todos los sonidos del juego por síntesis (numpy) y los guarda en js/sonido-datos.js
# como MP3 en base64, para que funcionen también abriendo index.html directamente (file://).
import numpy as np, subprocess, base64, os, tempfile, wave
SR = 22050
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(SR * d)) / SR

def adsr(n, a=.005, r=.1, curve=4):
    t = np.arange(n) / SR; e = np.ones(n)
    ia = max(1, int(a * SR)); e[:ia] = np.linspace(0, 1, ia)
    e *= np.exp(-t / max(r, 1e-3) * 1.0) if curve else 1
    return e
def dec(d, tau): return np.exp(-T(d) / tau)
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def lp(x, a):  # filtro paso bajo de un polo (a cerca de 1 = más grave)
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = a * s + (1 - a) * v; y[i] = s
    return y
def hp(x, a): return x - lp(x, a)
def sine(f, d, ph=0): return np.sin(2 * np.pi * np.cumsum(np.full(int(SR * d), f) if np.isscalar(f) else f) / SR + ph)
def echo(x, delay, g, n=5):
    y = np.concatenate([x, np.zeros(int(delay * SR * n))]); d = int(delay * SR)
    for k in range(1, n + 1): y[k * d:k * d + len(x)] += x * g ** k
    return y
def norm(x, peak=.9): m = np.max(np.abs(x)) or 1; return x / m * peak
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

out = {}
def save(name, x, br='48k', peak=.9):
    x = norm(np.asarray(x, dtype=float), peak)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, 'a.wav'); m = os.path.join(td, 'a.mp3')
        with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-codec:a', 'libmp3lame', '-b:a', br, m], check=True)
        out[name] = base64.b64encode(open(m, 'rb').read()).decode()

def loop_from(render, L, pad=.1):
    """render(dur) devuelve una señal periódica de periodo L; se toma un ciclo con margen 'pad' a cada lado."""
    x = render(3 * L)
    a = int((L - pad) * SR); b = int((2 * L + pad) * SR)
    return x[a:b]

# --- ambiente ---
def hum(d):
    t = T(d); f = 120
    x = .5 * np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*2*f*t) + .12*np.sin(2*np.pi*3*f*t) + .06*np.sign(np.sin(2*np.pi*f*t))
    x *= 1 + .15 * np.sin(2*np.pi*.5*t)
    return x * .6
save('zumbido', loop_from(hum, 4.0), '40k', .35)
def wind(d):
    n = lp(noise(d), .985); t = T(d)
    return n * (.6 + .4 * np.sin(2*np.pi*t/4.0)) * (.8 + .2*np.sin(2*np.pi*t/1.33))
save('viento', loop_from(wind, 8.0), '40k', .5)

# --- pasos ---
def step(kind, v):
    d = .16
    if kind == 'duro': x = hp(noise(d), .6) * dec(d, .012) + .6 * sine(90 + 10*v, d) * dec(d, .03)
    elif kind == 'madera': x = .8 * sine(180 + 25*v, d) * dec(d, .04) + .3 * hp(noise(d), .5) * dec(d, .008)
    elif kind == 'alfombra': x = lp(noise(d), .9) * dec(d, .03)
    else: x = hp(noise(d * 1.4), .4) * dec(d * 1.4, .05) * (1 + .5*np.sin(2*np.pi*40*T(d*1.4)))
    return x
for k in ['duro', 'madera', 'alfombra', 'hierba']:
    for v in (0, 1): save(f'paso_{k}_{v}', step(k, v), '32k', .8)

# --- puertas ---
d = .9; t = T(d)
f = 170 + 60*np.sin(2*np.pi*2.3*t) + 35*np.sin(2*np.pi*7.1*t) + 20*rng.standard_normal(len(t)).cumsum()/60
saw = 2 * ((np.cumsum(f)/SR) % 1) - 1
save('puerta_abre', lp(saw, .6) * np.minimum(1, t*12) * np.exp(-t*2.2) + .3*lp(noise(d), .8)*dec(d, .05))
d = .35; save('puerta_cierra', .9*sine(70, d)*dec(d, .07) + .5*lp(noise(d), .7)*dec(d, .03) + .2*sine(140, d)*dec(d, .04))

# --- Director ---
for name, f in [('tic', 1750), ('tac', 1250)]:
    d = .12; save(name, sine(f, d)*dec(d, .018) + .4*sine(f*2.4, d)*dec(d, .008) + .3*hp(noise(d), .3)*dec(d, .003))
d = .1; save('compas', sine(3200, d)*dec(d, .01) + .5*sine(4700, d)*dec(d, .006), '32k', .5)
d = 2.4; t = T(d)
cl = sum(sine(mtof(m), d) for m in (45, 46, 51, 52, 58)) / 5
save('atrapado', (cl * np.minimum(1, t*4) * np.exp(-t*.9) + .6*lp(noise(d), .7)*np.minimum(1, t*1.5)*np.exp(-t*1.2) + .8*sine(55*np.exp(-t*.4), d)*np.exp(-t*1.1)))

# --- interfaz y objetos ---
def chime(notes, step_=.07, tau=.25, d=None):
    d = d or step_ * len(notes) + tau * 3; x = np.zeros(int(SR*d))
    for i, m in enumerate(notes):
        s = int(i*step_*SR); seg = np.arange(len(x) - s) / SR
        x[s:] += (np.sin(2*np.pi*mtof(m)*seg) + .3*np.sin(2*np.pi*mtof(m)*3.01*seg)) * np.exp(-seg/tau)
    return x
save('coger', chime([79, 86]))
save('cuaderno', np.concatenate([lp(noise(.18), .5)*dec(.18, .05)*.6, chime([72, 76, 79, 84], .08)]))
save('acierto', chime([84, 91], .09, .2))
d = .45; save('fallo', lp(2*((np.cumsum(np.full(int(SR*d), 98.0))/SR) % 1)-1, .7) * np.minimum(1, T(d)*40) * dec(d, .3))
save('victoria', echo(chime([69, 72, 76, 81, 84, 88], .14, .5), .25, .35, 3))
d = 1.0; t = T(d); save('shh', hp(noise(d), .2) * np.minimum(1, t*8) * np.exp(-t*2.2) * (1 + .3*np.sin(2*np.pi*6*t)))
d = .3; t = T(d); save('bote', sine(160*np.exp(-t*6), d) * dec(d, .08) + .3*lp(noise(d), .6)*dec(d, .01))
d = .7; t = T(d); save('flash', .5*sine(600 + 2600*t/d, d)*np.minimum(1, t*6)*np.exp(-t*2) + .8*hp(noise(d), .3)*np.exp(-np.maximum(0, t-.5)*60)*(t > .5))
d = 1.2; t = T(d); save('cucharon', sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f, a, k in [(523, 1, 3), (1371, .6, 5), (2291, .4, 7), (3407, .25, 9)]))
def giggle():
    x = np.array([])
    for i in range(6):
        d = .09; t = T(d); f0 = 620 - i*30 + 40*np.sin(2*np.pi*12*t)
        v = sine(f0, d) * (np.sin(np.pi*t/d)) ; v = v + .4*sine(f0*2.5, d)*np.sin(np.pi*t/d)
        x = np.concatenate([x, v, np.zeros(int(.04*SR))])
    return x
save('risita', giggle())
d = .6; t = T(d); save('maquina', .9*sine(80, d)*dec(d, .1) + .6*lp(noise(d), .5)*(np.sin(2*np.pi*22*t) > .3)*np.exp(-t*4))
d = .5; t = T(d); save('aturdido', sine(300 + 200*np.sin(2*np.pi*9*t)*np.exp(-t*3), d) * dec(d, .2))
d = .35; t = T(d); save('chicle', lp(noise(d), .8) * np.sin(np.pi*t/d) * (1 + np.sin(2*np.pi*30*t)))
d = 1.1; t = T(d); save('tiza', sum(np.sin(2*np.pi*f*(1 + .02*np.sin(2*np.pi*13*t))*t) for f in (2900, 3400)) * np.minimum(1, t*10) * np.exp(-t*1.8) * .5)
def stairs():
    x = np.zeros(int(SR*1.3))
    for i in range(6):
        s = int(i*.2*SR); v = step('duro', i % 2); x[s:s+len(v)] += v * (.6 + .08*i)
    return x
save('escalera', stairs())
d = .5; t = T(d); save('zapatillas', sine(400 + 900*t, d) * dec(d, .25))
d = .25; save('clic', sine(900, d) * dec(d, .02) * .6, '32k', .5)

# --- música (composición original) ---
mel = [(76,2),(72,1),(69,1),(71,2), (72,2),(76,1),(74,1),(72,2), (71,2),(68,1),(71,1),(76,2), (69,6),
       (81,2),(79,1),(77,1),(76,2), (74,2),(77,1),(76,1),(74,2), (72,2),(71,1),(72,1),(74,1),(71,1), (68,3),(71,3),
       (72,1),(76,1),(81,2),(80,2), (77,2),(76,2),(74,2), (72,1),(71,1),(69,2),(68,2), (69,6)]
bass = [45, 45, 40, 45, 41, 38, 45, 40, 45, 38, 40, 45]
E = 60 / 84 / 2  # corchea
L = 12 * 6 * E
def menu_music(dur):
    x = np.zeros(int(SR*dur) + SR*3); t0 = 0.0
    while t0 < dur:
        tt = t0
        for m, n in mel:
            s = int(tt*SR); seg = T(3.0); f = mtof(m)
            tone = (np.sin(2*np.pi*f*seg) + .35*np.sin(2*np.pi*f*4.02*seg)*np.exp(-seg*9) + .15*np.sin(2*np.pi*f*2*seg)) * np.exp(-seg*1.6)
            x[s:s+len(tone)] += tone * .5
            tt += n * E
        for i, b in enumerate(bass):
            s = int((t0 + i*6*E)*SR); seg = T(6*E*1.4); f = mtof(b)
            pad = (np.sin(2*np.pi*f*seg) + .5*np.sin(2*np.pi*f*1.5*seg) + .3*np.sin(2*np.pi*f*2.003*seg)) * np.minimum(1, seg*3) * np.exp(-seg*.6)
            x[s:s+len(pad)] += pad * .18
        t0 += L
    x = x[:int(SR*dur)]
    return echo(x, .31, .3, 4)[:int(SR*dur)]
save('musica_menu', loop_from(menu_music, L), '64k', .7)
B = .5  # negra a 120
L2 = 16 * B
def chase(dur):
    x = np.zeros(int(SR*dur) + SR*2); t0 = 0.0
    seq = [33, 33, 33, 34, 33, 33, 36, 34]
    while t0 < dur:
        for i in range(32):
            s = int((t0 + i*B/2)*SR); seg = T(.24); f = mtof(seq[(i//4) % 8] if i % 4 == 0 else 33)
            v = lp(2*((f*seg) % 1)-1, .85) * np.exp(-seg*9) * (1.0 if i % 4 == 0 else .55)
            x[s:s+len(v)] += v * .6
            if i % 2 == 0:
                c = sine(1700 if i % 4 == 0 else 1250, .06) * dec(.06, .012); x[s:s+len(c)] += c * .25
        t0 += L2
    t = T(dur)
    x = x[:int(SR*dur)] + .07*np.sin(2*np.pi*mtof(70)*t)*(.5+.5*np.sin(2*np.pi*8*t)) + .07*np.sin(2*np.pi*mtof(69)*t)*(.5+.5*np.sin(2*np.pi*8*t+1))
    return x
save('musica_persecucion', loop_from(chase, L2), '56k', .75)

meta = {'zumbido': 4.0, 'viento': 8.0, 'musica_menu': L, 'musica_persecucion': L2}
dst = os.path.join(os.path.dirname(__file__), '..', 'js', 'sonido-datos.js')
with open(dst, 'w') as f:
    f.write('// Generado por herramientas/generar_sonidos.py — sonidos sintetizados, MP3 en base64.\n')
    f.write('const SONIDOS_LOOP=' + str({k: round(v, 4) for k, v in meta.items()}).replace("'", '"') + ';\n')
    f.write('const SONIDOS_DATOS={\n' + ',\n'.join(f'"{k}":"{v}"' for k, v in out.items()) + '\n};\n')
print(len(out), 'sonidos;', os.path.getsize(dst)//1024, 'KB')
