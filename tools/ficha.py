#!/usr/bin/env python3
"""
Measures every song and recorded sound in the app and writes web/src/05b-ficha.js ("FICHA"):
what the mix assistant knows about how each one sounds.

  lufs   loudness (EBU R128 integrated)          lra    loudness range (how much it swells and falls), in LU
  brilho spectral centroid, Hz (higher = brighter)
  bandas share of energy in the lows (<250 Hz), mids (250-4000 Hz) and highs (>4000 Hz)
  firme  how steady it is: spread of the short-term loudness, in dB (lower = steadier)
  For songs also:
  bpm    estimated beat (onset autocorrelation with a prior around 75 BPM); notas = onsets per second
  tom    estimated key (Krumhansl-Kessler profiles on a chroma), and tonica = the tonic in Hz near 130-260 Hz,
         corrected by the recording's own tuning (cents from A440)

Needs only ffmpeg, numpy and scipy.   Usage: python3 tools/ficha.py   (from the repo root)
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import stft, find_peaks

RAIZ = Path(__file__).resolve().parent.parent
MIDIA = RAIZ / 'native' / 'midia'
SR = 22050
NOMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
# Krumhansl-Kessler key profiles
MAIOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MENOR = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def decodificar(f, sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', str(f), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)


def ebur128(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(f), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True).stderr.decode()
    i = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
    lra = float(re.findall(r'LRA:\s+([\d.]+) LU', r)[-1])
    return i, lra


def espectro(x):
    f, _, Z = stft(x, fs=SR, nperseg=4096, noverlap=2048)
    p = (np.abs(Z) ** 2).mean(axis=1)
    tot = p.sum() + 1e-12
    brilho = float((f * p).sum() / tot)
    bandas = [float(p[f < 250].sum() / tot), float(p[(f >= 250) & (f < 4000)].sum() / tot), float(p[f >= 4000].sum() / tot)]
    return brilho, bandas


def firmeza(x):
    """Spread (dB) of the loudness in 400 ms windows, ignoring the quietest 10% (pauses between notes)."""
    n = int(0.4 * SR)
    k = len(x) // n
    if k < 5:
        return 0.0
    r = np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(axis=1)) + 1e-9
    db = 20 * np.log10(r)
    db = db[db > np.percentile(db, 10)]
    return float(np.std(db))


def andamento(x):
    """Beat (BPM) from the autocorrelation of an onset envelope, and onsets per second."""
    hop = 256
    _, _, Z = stft(x, fs=SR, nperseg=1024, noverlap=1024 - hop)
    m = np.log1p(100 * np.abs(Z))
    fluxo = np.maximum(0, np.diff(m, axis=1)).sum(axis=0)
    fluxo = fluxo - np.convolve(fluxo, np.ones(43) / 43, mode='same')      # remove the slow trend (~0.5 s)
    fluxo = np.maximum(fluxo, 0)
    fps = SR / hop
    picos, _ = find_peaks(fluxo, height=np.percentile(fluxo, 90), distance=int(0.1 * fps))
    notas = len(picos) / (len(x) / SR)
    o = fluxo - fluxo.mean()
    ac = np.correlate(o, o, mode='full')[len(o) - 1:]
    ac /= ac[0] + 1e-12
    bpms = np.arange(40, 181)
    lags = fps * 60 / bpms
    val = np.interp(lags, np.arange(len(ac)), ac)
    prior = np.exp(-0.5 * (np.log2(bpms / 75.0) / 0.9) ** 2)               # beats near 75 are more likely
    pont = val * prior
    i = int(np.argmax(pont))
    return int(bpms[i]), float(notas), float(val[i])


def tonalidade(x):
    """Key from a chroma (with the recording's tuning measured first) and the tonic in Hz near 130-260 Hz."""
    f, _, Z = stft(x, fs=SR, nperseg=8192, noverlap=4096)
    mag = np.abs(Z)
    sel = (f >= 60) & (f <= 2000)
    f, mag = f[sel], mag[sel]
    media = mag.mean(axis=1)
    # tuning: the spectral peaks' deviation from the A440 grid, as a circular mean (weighted by strength)
    pk, _ = find_peaks(media, height=media.max() * 0.02)
    p = 69 + 12 * np.log2(f[pk] / 440.0)
    ang = 2 * np.pi * (p - np.round(p))
    w = media[pk]
    cents = float(np.angle((w * np.exp(1j * ang)).sum()) / (2 * np.pi) * 100)
    nota = np.round(69 + 12 * np.log2(f / 440.0) - cents / 100).astype(int) % 12
    croma = np.zeros(12)
    peso = np.sqrt(mag)
    for c in range(12):
        croma[c] = peso[nota == c].sum()
    croma /= croma.sum()
    melhor = (-2, None, None)
    for t in range(12):
        for modo, perfil in (('maior', MAIOR), ('menor', MENOR)):
            r = np.corrcoef(croma, np.roll(perfil, t))[0, 1]
            if r > melhor[0]:
                melhor = (r, t, modo)
    r, t, modo = melhor
    hz = 440.0 * 2 ** ((t - 9) / 12 + cents / 1200)                      # the tonic near A4, tuned like the recording
    while hz > 260:
        hz /= 2
    while hz < 130:
        hz *= 2
    return {'nota': NOMES[t], 'modo': modo, 'certeza': round(float(r), 2), 'cents': round(cents), 'tonica': round(hz, 2)}


# what the scores say (the measurement mixes up some keys with their dominant, and rubato piano has no
# steady beat to measure): key, mode and the composer's tempo marking. Generated songs keep the measurement.
CONHECIDO = {
    'R01': ('Eb', 'maior', 'Andante'), 'R02': ('Bb', 'menor', 'Larghetto'), 'R03': ('C#', 'maior', 'Lento sostenuto'),
    'R04': ('Eb', 'maior', 'Lento sostenuto'), 'R05': ('E', 'maior', 'Lento'), 'R06': ('E', 'menor', 'Andante'),
    'R07': ('G', 'maior', 'Aria'), 'R08': ('D', 'maior', 'Lent'),
}
LENTO = {'M03': 'lento', 'M04': 'lento', 'M07': 'lento', 'M08': 'lento', 'M10': 'lento', 'M11': 'calmo', 'E01': 'calmo', 'T01': 'animado', 'T03': 'animado', 'T04': 'animado', 'T05': 'animado'}
# songs made to a tempo: the asked tempo is kept when the measure agrees with it (or with its double or half)
PEDIDO_BPM = {'T01': 128, 'T03': 136, 'T04': 140, 'T05': 125, 'E01': 75}


def tonica_hz(nota, cents):
    hz = 440.0 * 2 ** ((NOMES.index(nota) - 9) / 12 + cents / 1200)
    while hz > 260:
        hz /= 2
    while hz < 130:
        hz *= 2
    return round(hz, 2)


def medir(f, musica):
    x = decodificar(f)
    i, lra = ebur128(f)
    brilho, bandas = espectro(x)
    d = {'lufs': round(i, 1), 'lra': round(lra, 1), 'brilho': round(brilho), 'bandas': [round(b, 3) for b in bandas], 'firme': round(firmeza(x), 1),
         'dur': round(len(x) / SR)}
    if musica:
        bpm, notas, forca = andamento(x)
        tom = tonalidade(x)
        k = f.stem
        if k in CONHECIDO:
            nota, modo, marca = CONHECIDO[k]
            tom = {'nota': nota, 'modo': modo, 'fonte': 'partitura', 'cents': tom['cents'], 'tonica': tonica_hz(nota, tom['cents'])}
            d.update({'andamento': 'calmo' if marca == 'Andante' else 'lento', 'marcacao': marca, 'bpm': None})
        else:
            tom['fonte'] = 'medido'
            if k in PEDIDO_BPM:
                pedido = PEDIDO_BPM[k]
                if any(abs(c - pedido) / pedido < 0.08 for c in (bpm, bpm * 2, bpm / 2)):
                    bpm, forca = pedido, max(forca, 0.3)
                print(f'{k}: tempo pedido {pedido}, medido {bpm}', file=sys.stderr)
            d.update({'andamento': LENTO.get(k, 'lento'), 'bpm': bpm if forca >= 0.3 else None})
        d.update({'notas': round(notas, 2), 'batida': round(forca, 2), 'tom': tom})
    return d


def main():
    ficha = {}
    musicas = list((MIDIA / 'musicas').glob('*.ogg')) + list((RAIZ / 'web' / 'sons' / 'musicas').glob('*.ogg'))   # as da página também
    for f in sorted(musicas, key=lambda f: f.name):
        ficha['midia/musicas/' + f.name] = medir(f, True)
        print(f.name, ficha['midia/musicas/' + f.name], file=sys.stderr)
    for pasta in ('sons', 'ruidos'):
        for f in sorted((MIDIA / pasta).glob('*.ogg')):
            ficha[f'midia/{pasta}/{f.name}'] = medir(f, False)
            print(f.name, ficha[f'midia/{pasta}/{f.name}'], file=sys.stderr)
    corpo = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in ficha.items())
    (RAIZ / 'web' / 'src' / '05b-ficha.js').write_text(
        '/* ---------- a ficha de cada som (gerada por tools/ficha.py; não editar à mão) ----------\n'
        '   lufs: volume medido; lra: quanto cresce e diminui; brilho: centro do espectro em Hz;\n'
        '   bandas: parte da energia em graves (<250 Hz), médios e agudos (>4 kHz); firme: oscilação do volume em dB.\n'
        '   Músicas: bpm (batida estimada), notas por segundo, tom (tonalidade estimada, afinação em cents e a tônica em Hz). */\n'
        f'const FICHA = {{\n{corpo},\n}};\n')
    print('ok:', len(ficha), 'itens', file=sys.stderr)


if __name__ == '__main__':
    main()
