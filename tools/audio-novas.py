#!/usr/bin/env python3
"""Adds new voice blocks to the app without touching the clips it already has.

Reads audio/vozes-novas.json (for each language, block and voice: the ElevenLabs takes, best
first), keeps every take in audio/fontes-voz/ (the links expire), and cuts the first take into one
clip per sentence: by its pauses when they match the script exactly (best for short words, like the
breathing count: a speech recognizer can stretch one word's clip over the next), otherwise by what
is actually said (tools/audio-alinhar.py). A sentence not found is taken from the next take. The clips join native/midia/voz (Portuguese) or
native/midia/voz-<lang>/, and their map joins web/src/voz-<lang>.json; every other clip stays.
With "destino": "web" they go with the page instead (web/sons/voz-<lang>/, 32 kbps, map in web/src/voz-web.json),
so they reach the phone through the automatic update, with no new APK.
Writes the report to audio/vozes-novas-relatorio.txt.
Usage: python3 tools/audio-novas.py audio/vozes-novas.json"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
rel = []


def baixar(url, destino):
    ultimo = None
    for tent in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'ForNowApp/1.0'}), timeout=120) as r, open(destino, 'wb') as f:
                f.write(r.read())
            return
        except Exception as e:  # noqa: BLE001
            ultimo = e
            time.sleep(3 * (tent + 1))
    raise ultimo


def trechos_falados(f, ruido=-40, minimo=0.35):
    """The spoken stretches of a file (start, end), by its silences; blips under 0.15 s are ignored."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', f'silencedetect=noise={ruido}dB:d={minimo}', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    dur = sum(float(x) * m for x, m in zip(re.search(r'Duration: (\d+):(\d+):([\d.]+)', r).groups(), (3600, 60, 1)))
    ini = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    fim = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    partes, t = [], 0.0
    for a, b in zip(ini, fim + [dur] * (len(ini) - len(fim))):
        if a - t > 0.15:
            partes.append((t, a))
        t = b
    if dur - t > 0.15:
        partes.append((t, dur))
    return partes, dur


def cortar_pausas(lang, voz, frases, f, tmp):
    """One clip per sentence by the pauses, if their count matches the script; {} otherwise.
    The pauses between sentences ([long pause]) are longer than the ones inside a sentence, so it
    tries the longest silence first and goes down until the count matches."""
    contagens = []
    for minimo in (1.1, 0.9, 0.7, 0.5, 0.35):
        partes, dur = trechos_falados(f, minimo=minimo)
        contagens.append(len(partes))
        if len(partes) == len(frases):
            break
    if len(partes) != len(frases):
        rel.append(f'  {lang}/{voz}: pelas pausas achei {contagens} trechos para {len(frases)} frases; vou pelo que é falado')
        return {}
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    g = min(-23.0 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), -2.0 - float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1]))
    out = {}
    os.makedirs(os.path.join(tmp, 'pausas', voz), exist_ok=True)
    for k, ((a, b), texto) in enumerate(zip(partes, frases)):
        ini = max(0.0, a - 0.10)
        fim = min(b + 0.20, partes[k + 1][0] - 0.05) if k + 1 < len(partes) else min(dur, b + 0.20)
        destino = os.path.join(tmp, 'pausas', voz, hashlib.sha1(texto.strip().encode('utf-8')).hexdigest()[:12] + '.ogg')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{ini:.3f}', '-to', f'{fim:.3f}', '-i', f,
                        '-af', f'afade=t=in:d=0.03,areverse,afade=t=in:d=0.12,areverse,volume={g:.2f}dB',
                        '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '64k', '-application', 'audio', destino], check=True)
        out[texto] = destino
    rel.append(f'  {lang}/{voz}: {len(out)} frases cortadas pelas pausas (ganho {g:+.1f} dB)')
    return out


def cortar(lang, blocos, voz, tomada, url, tmp):
    """Cuts one take of the given blocks for one voice; returns {sentence: clip file}."""
    pack = os.path.join(tmp, f'pack-{lang}-{voz}-{tomada}')
    out = os.path.join(tmp, f'split-{lang}-{voz}-{tomada}')
    rot = json.load(open(os.path.join(RAIZ, 'audio', f'roteiro-{lang}.json'), encoding='utf-8'))
    rot['blocos'] = [b for b in rot['blocos'] if b['id'] in blocos]
    rot['vozes'] = {voz: rot['vozes'][voz]}
    os.makedirs(os.path.join(pack, 'vozes', voz), exist_ok=True)
    for b in blocos:
        baixar(url, os.path.join(pack, 'vozes', voz, b + '.mp3'))
    rp = os.path.join(tmp, f'roteiro-{lang}-{voz}-{tomada}.json')
    json.dump(rot, open(rp, 'w', encoding='utf-8'), ensure_ascii=False)
    r = subprocess.run([sys.executable, os.path.join(RAIZ, 'tools', 'audio-alinhar.py'), pack, out, rp], capture_output=True, text=True)
    rel.append(f'  {lang}/{voz} tomada {tomada + 1}: ' + (r.stdout.strip().splitlines() or ['(sem saída)'])[0])
    if r.returncode:
        rel.append('   ' + r.stderr.strip()[-400:])
        return {}, out
    mapa = json.load(open(os.path.join(out, f'voz-{lang}.json'), encoding='utf-8')).get(voz, {})
    return mapa, out


def guardar_fontes(cfg):
    """Keeps every take in the repository (audio/fontes-voz/), since the links expire: the blocks
    can then be cut again later without asking ElevenLabs for new ones."""
    pasta = os.path.join(RAIZ, 'audio', 'fontes-voz')
    os.makedirs(pasta, exist_ok=True)
    for it in cfg['itens']:
        for k, url in enumerate(it['tomadas']):
            dest = os.path.join(pasta, f"{it['idioma']}-{it['voz']}-{it['bloco']}-t{k + 1}.mp3")
            if os.path.exists(dest):
                continue
            try:
                baixar(url, dest)
                rel.append(f'guardou {os.path.basename(dest)} ({os.path.getsize(dest) // 1024} KB)')
            except Exception as e:  # noqa: BLE001
                rel.append(f'não guardou {os.path.basename(dest)}: {e}')


def main():
    cfg = json.load(open(sys.argv[1], encoding='utf-8'))
    guardar_fontes(cfg)
    if cfg.get('so_guardar'):
        open(os.path.join(RAIZ, 'audio', 'vozes-novas-relatorio.txt'), 'w', encoding='utf-8').write('\n'.join(rel) + '\n')
        print('\n'.join(rel))
        return
    novos = {}
    web = cfg.get('destino') == 'web'
    with tempfile.TemporaryDirectory() as tmp:
        for it in cfg['itens']:
            lang, voz, bloco = it['idioma'], it['voz'], it['bloco']
            frases = next(b['frases'] for b in json.load(open(os.path.join(RAIZ, 'audio', f'roteiro-{lang}.json'), encoding='utf-8'))['blocos'] if b['id'] == bloco)
            fonte = os.path.join(RAIZ, 'audio', 'fontes-voz', f"{lang}-{voz}-{bloco}-t1.mp3")
            achadas = cortar_pausas(lang, voz, frases, fonte, tmp) if os.path.exists(fonte) else {}
            for k, url in enumerate(it['tomadas']):
                falta = [f for f in frases if f not in achadas]
                if not falta:
                    break
                try:
                    mapa, out = cortar(lang, [bloco], voz, k, url, tmp)
                except Exception as e:  # noqa: BLE001
                    rel.append(f'  {lang}/{voz} tomada {k + 1}: FALHOU {e}')
                    continue
                for f in falta:
                    if f in mapa:
                        achadas[f] = os.path.join(out, 'voz', mapa[f])
            if web:
                # na página (web/sons/voz-<lang>/<voz>/), em 32 kbps: chega pela atualização automática, sem APK
                dest = os.path.join(RAIZ, 'web', 'sons', f'voz-{lang}', voz)
                os.makedirs(dest, exist_ok=True)
                for f, arq in achadas.items():
                    nome = os.path.basename(arq)
                    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', arq, '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '32k',
                                    '-application', 'voip', os.path.join(dest, nome)], check=True)
                    novos.setdefault(lang, {}).setdefault(voz, {})[f] = f'voz-{lang}/{voz}/{nome[:-4]}'
            else:
                pasta = 'voz' if lang == 'pt' else f'voz-{lang}'
                dest = os.path.join(RAIZ, 'native', 'midia', pasta, voz)
                os.makedirs(dest, exist_ok=True)
                for f, arq in achadas.items():
                    shutil.copy(arq, os.path.join(dest, os.path.basename(arq)))
                    novos.setdefault(lang, {}).setdefault(voz, {})[f] = f'midia/{pasta}/{voz}/{os.path.basename(arq)}'
            faltaram = [f for f in frases if f not in achadas]
            rel.append(f'{lang}/{voz} {bloco}: {len(achadas)} de {len(frases)} frases' + (f'; faltaram {faltaram} (o app lê com a voz do celular)' if faltaram else ''))
    if web:
        caminho = os.path.join(RAIZ, 'web', 'src', 'voz-web.json')
        mapa = json.load(open(caminho, encoding='utf-8'))
        for lang, vozes in novos.items():
            for voz, m in vozes.items():
                mapa.setdefault(lang, {}).setdefault(voz, {}).update(m)
        json.dump(mapa, open(caminho, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
    else:
        for lang, vozes in novos.items():
            caminho = os.path.join(RAIZ, 'web', 'src', f'voz-{lang}.json')
            mapa = json.load(open(caminho, encoding='utf-8'))
            for voz, m in vozes.items():
                mapa.setdefault(voz, {}).update(m)
            json.dump(mapa, open(caminho, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
    open(os.path.join(RAIZ, 'audio', 'vozes-novas-relatorio.txt'), 'w', encoding='utf-8').write('\n'.join(rel) + '\n')
    print('\n'.join(rel))


if __name__ == '__main__':
    main()
