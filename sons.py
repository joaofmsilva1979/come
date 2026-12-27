# python3 sons.py <dossier des originaux> : coupe, nivelle et exporte les sons du jeu dans assets/sons, sans métadonnées.
import glob, os, subprocess, sys
import numpy as np
SR, D, S = 44100, sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets/sons')
os.makedirs(S, exist_ok=True)
def lire(motif, a, b, filtre='anull'):
    f = [x for x in os.listdir(D) if x.startswith(motif)]; assert len(f) == 1, (motif, f)
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(D, f[0]), '-vn', '-af', filtre, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(r, np.float32)[int(a * SR):int(b * SR)].copy()
def fondu(x, e, s):
    n, m = int(e * SR), int(s * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
def niveau(x, db, pic=0.89):   # même force perçue pour tous, sans saturer
    y = x[np.abs(x) > 0.02]; x = x * (10 ** (db / 20) / np.sqrt(np.mean(y ** 2))); return np.tanh(x / pic) * pic
def boucle(x, c):   # la fin se fond dans le début ; 0,3 s de marge de chaque côté, car le MP3 ajoute du silence aux bords
    n, k = int(c * SR), np.sqrt(np.linspace(0, 1, int(c * SR))); L = len(x) - n
    y = x[:L].copy(); y[:n] = x[:n] * k + x[L:] * k[::-1]; m = int(0.3 * SR); return np.concatenate([y[-m:], y, y[:m]])
def egal(x):   # brouhaha régulier : on efface les grandes vagues de volume
    w = int(1.2 * SR); e = np.sqrt(np.convolve(np.pad(x ** 2, (w // 2, w - w // 2 - 1), 'edge'), np.ones(w) / w, 'valid')); return x / (e + 1e-4) ** 0.8
def ecrire(nom, x, debit='64k'):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', debit, os.path.join(S, nom + '.mp3')], input=x.astype(np.float32).tobytes(), check=True); print(nom, round(len(x) / SR, 2), 's')
# le cri dure 10 s : on en retire le milieu, tenu sur la même note, pour garder le début et la fin
cri, suite, n = lire('But', 0.88, 6.0), lire('But', 10.5, 13.05), int(0.4 * SR); k = np.sqrt(np.linspace(0, 1, n))
ecrire('goal', niveau(fondu(np.concatenate([cri[:-n], cri[-n:] * k[::-1] + suite[:n] * k, suite[n:]]), 0.02, 0.15), -15))
ecrire('chute', niveau(fondu(lire('Chute', 0.76, 3.85), 0.01, 0.15), -15))
ecrire('but', niveau(fondu(lire('Come 1', 0.68, 1.62), 0.01, 0.08), -15))
ecrire('bienjoue', niveau(fondu(lire('Come 1', 2.26, 3.16), 0.01, 0.06), -15))
ecrire('allezcome', niveau(fondu(lire('Come 1', 7.42, 9.13), 0.01, 0.06), -15))
ecrire('allez', niveau(fondu(lire('Come 2', 0.95, 4.42), 0.01, 0.1), -15))
ecrire('jambes', niveau(fondu(lire('Come 2', 6.5, 8.92), 0.01, 0.08), -15))
stade = lire('SFX', 0.4, 13.4)
ecrire('stade', boucle(niveau(egal(stade), -17), 2.5))
ecrire('clameur', niveau(fondu(lire('SFX', 0.5, 5.6), 0.25, 2.2), -14))
# ambiances de match, coupées à la longueur exacte de leur refrain pour rester en rythme
ecrire('chants', boucle(niveau(lire('ambiance match de foot.', 0.3, 0.3 + 16.812 + 1.5), -17), 1.5))
ecrire('france', boucle(niveau(lire('ambiance match de foot,', 0.3, 0.3 + 17.351 + 0.8), -17), 0.8))
# périphérique enregistré en roulant : gardé grave et sourd, comme un gros véhicule qui passe
ecrire('bus', boucle(niveau(egal(lire('bruit', 34, 49, 'highpass=f=70,lowpass=f=950')), -17), 2))
# la tribune : « Allez Côme ! » répété par 28 voix un peu décalées, plus graves ou plus aiguës
def choeur(motif, a, b):
    v, h = lire(motif, a, b), np.random.default_rng(10); T = int((b - a + 0.45) * SR); y = np.zeros(T * 4)
    for t in range(4):
        for _ in range(28):
            p = h.uniform(0.8, 1.28); q = np.interp(np.arange(0, len(v) - 1, p), np.arange(len(v)), v); i = t * T + int(h.uniform(0, 0.13) * SR); j = np.arange(i, i + len(q)) % len(y); y[j] += q * h.uniform(0.3, 1)
    y /= np.abs(y).max(); r = y.copy()
    for d, g in ((0.083, 0.4), (0.171, 0.3), (0.29, 0.2)): r += np.roll(y, int(d * SR)) * g
    m = int(0.3 * SR); r = niveau(r, -16); return np.concatenate([r[-m:], r, r[:m]])
ecrire('tribune', choeur('Come 1', 7.45, 9.12))
ecrire('tribune2', choeur('Come 1', 8.17, 9.12))
